// Inspects natural image dimensions and applies a subtle 2x high-quality
// unsharp-mask crispness pass for small (< 900px wide) gallery photos so they
// look clean when printed at 300 DPI. Gracefully falls back on CORS errors.

const metaCache = new Map();
const enhancedCache = new Map();

const loadImg = (url, useCors) =>
  new Promise((resolve, reject) => {
    const img = new Image();
    if (useCors) img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = url;
  });

export async function inspectPhoto(url) {
  if (!url) return null;
  if (metaCache.has(url)) return metaCache.get(url);
  try {
    let img;
    try {
      img = await loadImg(url, true);
    } catch {
      img = await loadImg(url, false);
    }
    const width = img.naturalWidth || 0;
    const height = img.naturalHeight || 0;
    const result = { width, height, isLowRes: width > 0 && width < 900 };
    metaCache.set(url, result);
    return result;
  } catch {
    return null;
  }
}

// Subtle unsharp-mask convolution (3×3 sharpen kernel blended at low strength)
// to restore edge crispness on small gallery photos without creating halos.
export async function enhanceLowResPhoto(url) {
  if (!url || url.startsWith("blob:") || url.startsWith("data:")) return null;
  if (enhancedCache.has(url)) return enhancedCache.get(url);

  try {
    const img = await loadImg(url, true);
    const nw = img.naturalWidth || 0;
    const nh = img.naturalHeight || 0;
    if (!nw || nw >= 900) {
      enhancedCache.set(url, null);
      return null;
    }

    const factor = Math.min(2, Math.max(1.5, 1400 / nw));
    const w = Math.round(nw * factor);
    const h = Math.round(nh * factor);

    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, 0, 0, w, h);

    const src = ctx.getImageData(0, 0, w, h);
    const out = ctx.createImageData(w, h);
    const s = src.data;
    const d = out.data;

    // Gentle sharpen kernel blended at 28% strength: [0, -a, 0; -a, 1+4a, -a; 0, -a, 0]
    const a = 0.28;
    const center = 1 + 4 * a;

    for (let y = 0; y < h; y += 1) {
      for (let x = 0; x < w; x += 1) {
        const i = (y * w + x) * 4;
        if (x === 0 || y === 0 || x === w - 1 || y === h - 1) {
          d[i] = s[i];
          d[i + 1] = s[i + 1];
          d[i + 2] = s[i + 2];
          d[i + 3] = s[i + 3];
          continue;
        }
        const up = ((y - 1) * w + x) * 4;
        const dn = ((y + 1) * w + x) * 4;
        const lt = (y * w + (x - 1)) * 4;
        const rt = (y * w + (x + 1)) * 4;

        for (let c = 0; c < 3; c += 1) {
          const val =
            s[i + c] * center -
            (s[up + c] + s[dn + c] + s[lt + c] + s[rt + c]) * a;
          d[i + c] = val < 0 ? 0 : val > 255 ? 255 : Math.round(val);
        }
        d[i + 3] = s[i + 3];
      }
    }

    ctx.putImageData(out, 0, 0);
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
    if (!blob) return null;
    const objectUrl = URL.createObjectURL(blob);
    enhancedCache.set(url, objectUrl);
    return objectUrl;
  } catch {
    enhancedCache.set(url, null);
    return null;
  }
}
