// Zero-dependency browser headshot cutout helper.
// Uses NO Vite-bundled npm imports so Base44's cloud bundler always builds
// cleanly. Attempts optional runtime CDN segmentation (/* @vite-ignore */),
// then falls back to an instant HTML5 Canvas edge-connected background remover
// + soft portrait feathering so headshots composite smoothly over the home field.

const cache = new Map();
const pending = new Map();

const loadImage = (url) =>
  new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = url;
  });

const colorDist = (r1, g1, b1, r2, g2, b2) =>
  Math.abs(r1 - r2) + Math.abs(g1 - g2) + Math.abs(b1 - b2);

// Zero-dependency Canvas cutout: flood-fills uniform exterior backgrounds
// (solid studio/school portrait backdrops) to transparent, and applies a gentle
// portrait edge feather so the player blends cleanly onto the home diamond.
async function canvasCutout(imageUrl) {
  try {
    const img = await loadImage(imageUrl);
    const maxDim = 2400;
    const scale = Math.min(1, maxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
    const w = Math.max(1, Math.round((img.naturalWidth || 600) * scale));
    const h = Math.max(1, Math.round((img.naturalHeight || 600) * scale));

    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    ctx.drawImage(img, 0, 0, w, h);

    const imgData = ctx.getImageData(0, 0, w, h);
    const data = imgData.data;

    // Sample average background color from the top-left, top-right, and top-center corners
    const samples = [
      [2, 2],
      [w - 3, 2],
      [Math.floor(w * 0.5), 2],
      [2, Math.floor(h * 0.3)],
      [w - 3, Math.floor(h * 0.3)],
    ];
    let sr = 0;
    let sg = 0;
    let sb = 0;
    samples.forEach(([sx, sy]) => {
      const i = (sy * w + sx) * 4;
      sr += data[i];
      sg += data[i + 1];
      sb += data[i + 2];
    });
    sr /= samples.length;
    sg /= samples.length;
    sb /= samples.length;

    // Edge-connected flood fill for pixels close to the exterior backdrop color
    const threshold = 95;
    const visited = new Uint8Array(w * h);
    const queue = new Int32Array(w * h);
    let head = 0;
    let tail = 0;

    const tryPush = (x, y) => {
      const idx = y * w + x;
      if (visited[idx]) return;
      const i = idx * 4;
      if (colorDist(data[i], data[i + 1], data[i + 2], sr, sg, sb) <= threshold) {
        visited[idx] = 1;
        queue[tail++] = idx;
      }
    };

    for (let x = 0; x < w; x += 1) {
      tryPush(x, 0);
      tryPush(x, h - 1);
    }
    for (let y = 0; y < h; y += 1) {
      tryPush(0, y);
      tryPush(w - 1, y);
    }

    let removed = 0;
    while (head < tail) {
      const idx = queue[head++];
      const x = idx % w;
      const y = (idx - x) / w;
      data[idx * 4 + 3] = 0;
      removed += 1;
      if (x + 1 < w) tryPush(x + 1, y);
      if (x - 1 >= 0) tryPush(x - 1, y);
      if (y + 1 < h) tryPush(x, y + 1);
      if (y - 1 >= 0) tryPush(x, y - 1);
    }

    // Soften 1px fringe around removed background pixels
    if (removed > w * h * 0.06) {
      for (let y = 1; y < h - 1; y += 1) {
        for (let x = 1; x < w - 1; x += 1) {
          const idx = y * w + x;
          const a = data[idx * 4 + 3];
          if (
            a > 0 &&
            (data[(idx + 1) * 4 + 3] === 0 ||
              data[(idx - 1) * 4 + 3] === 0 ||
              data[(idx + w) * 4 + 3] === 0 ||
              data[(idx - w) * 4 + 3] === 0)
          ) {
            data[idx * 4 + 3] = Math.round(a * 0.45);
          }
        }
      }
      ctx.putImageData(imgData, 0, 0);
    } else {
      // Busy outdoor background: apply a soft portrait oval feather so the
      // headshot blends smoothly onto the home diamond without hard box edges.
      ctx.putImageData(imgData, 0, 0);
      ctx.globalCompositeOperation = "destination-in";
      const grad = ctx.createRadialGradient(
        w * 0.5,
        h * 0.44,
        Math.min(w, h) * 0.24,
        w * 0.5,
        h * 0.46,
        Math.max(w, h) * 0.54
      );
      grad.addColorStop(0, "rgba(0,0,0,1)");
      grad.addColorStop(0.72, "rgba(0,0,0,0.96)");
      grad.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    }

    const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
    if (!blob) return null;
    return { objectUrl: URL.createObjectURL(blob), blob };
  } catch {
    return null;
  }
}

async function tryCdnCutout(imageUrl) {
  try {
    const cdnUrl = "https://esm.sh/@imgly/background-removal@1.7.0";
    const mod = await import(/* @vite-ignore */ cdnUrl);
    const removeBg = mod?.removeBackground || mod?.default;
    if (typeof removeBg !== "function") return null;
    const blob = await removeBg(imageUrl, { output: { format: "image/png", quality: 0.92 } });
    if (!blob) return null;
    return { objectUrl: URL.createObjectURL(blob), blob };
  } catch {
    return null;
  }
}

export async function removePhotoBackground(imageUrl) {
  if (!imageUrl) return null;
  if (cache.has(imageUrl)) return cache.get(imageUrl);
  if (pending.has(imageUrl)) return pending.get(imageUrl);

  const task = (async () => {
    try {
      const result = (await tryCdnCutout(imageUrl)) || (await canvasCutout(imageUrl));
      if (result) cache.set(imageUrl, result);
      return result;
    } catch {
      return null;
    } finally {
      pending.delete(imageUrl);
    }
  })();

  pending.set(imageUrl, task);
  return task;
}
