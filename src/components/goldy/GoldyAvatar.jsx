import { useEffect, useRef } from "react";

const TURN_MS = 7000;
const CREAM = [244, 236, 220];
const RED = [156, 34, 46];
const GOLD = [186, 124, 28];
const RIB = [14, 14, 16];

const clampByte = (n) => Math.max(0, Math.min(255, Math.round(n)));

const normalize = (x, y, z) => {
  const length = Math.hypot(x, y, z) || 1;
  return [x / length, y / length, z / length];
};

// Two horseshoe seams. Each stitch is a short dash across the seam,
// the way the red thread sits on a real baseball.
const THREAD2 = 0.00072;
const STITCHES = (() => {
  const stitches = [];
  for (const sign of [-1, 1]) {
    const steps = 64;
    const points = [];
    for (let i = 0; i <= steps; i += 1) {
      const lat = -1.2 + (2.4 * i) / steps;
      const lon = sign * (0.28 + 0.7 * Math.cos(lat) ** 2);
      const cl = Math.cos(lat);
      points.push([cl * Math.sin(lon), Math.sin(lat), cl * Math.cos(lon)]);
    }
    for (let i = 2; i < points.length - 2; i += 3) {
      const point = points[i];
      const prev = points[i - 1];
      const next = points[i + 1];
      let tx = next[0] - prev[0];
      let ty = next[1] - prev[1];
      let tz = next[2] - prev[2];
      const tangentLength = Math.hypot(tx, ty, tz) || 1;
      tx /= tangentLength;
      ty /= tangentLength;
      tz /= tangentLength;
      let sx = point[1] * tz - point[2] * ty;
      let sy = point[2] * tx - point[0] * tz;
      let sz = point[0] * ty - point[1] * tx;
      const sideLength = Math.hypot(sx, sy, sz) || 1;
      sx = sx / sideLength + tx * 0.72 * sign;
      sy = sy / sideLength + ty * 0.72 * sign;
      sz = sz / sideLength + tz * 0.72 * sign;
      const leanLength = Math.hypot(sx, sy, sz) || 1;
      sx /= leanLength;
      sy /= leanLength;
      sz /= leanLength;
      const len = 0.058;
      stitches.push([
        normalize(point[0] + sx * len, point[1] + sy * len, point[2] + sz * len),
        normalize(point[0] - sx * len, point[1] - sy * len, point[2] - sz * len),
      ]);
    }
  }
  return stitches;
})();

const baseballStitch = (x, y, z) => {
  for (let i = 0; i < STITCHES.length; i += 1) {
    const a = STITCHES[i][0];
    const b = STITCHES[i][1];
    const abx = b[0] - a[0];
    const aby = b[1] - a[1];
    const abz = b[2] - a[2];
    const apx = x - a[0];
    const apy = y - a[1];
    const apz = z - a[2];
    const ab2 = abx * abx + aby * aby + abz * abz || 1;
    let u = (apx * abx + apy * aby + apz * abz) / ab2;
    if (u < 0) u = 0;
    else if (u > 1) u = 1;
    const dx = apx - abx * u;
    const dy = apy - aby * u;
    const dz = apz - abz * u;
    if (dx * dx + dy * dy + dz * dz < THREAD2) return true;
  }
  return false;
};

const rib = (lon, lat) => {
  let local = lon > 0 ? lon - Math.PI : lon + Math.PI;
  const equator = Math.abs(lat) < 0.075;
  const center = Math.abs(local) < 0.07;
  const left = Math.abs(local - 0.72 * Math.sin(lat * 1.15)) < 0.055;
  const right = Math.abs(local + 0.72 * Math.sin(lat * 1.15)) < 0.055;
  return equator || center || left || right;
};

const paint = (ctx, px, angle) => {
  const image = ctx.createImageData(px, px);
  const data = image.data;
  const radius = px / 2;
  const cosA = Math.cos(angle);
  const sinA = Math.sin(angle);

  for (let y = 0; y < px; y += 1) {
    for (let x = 0; x < px; x += 1) {
      const nx = (x + 0.5 - radius) / radius;
      const ny = (y + 0.5 - radius) / radius;
      const dist2 = nx * nx + ny * ny;
      const index = (y * px + x) * 4;
      if (dist2 >= 1) {
        data[index + 3] = 0;
        continue;
      }
      const nz = Math.sqrt(1 - dist2);
      const ox = nx * cosA + nz * sinA;
      const oz = -nx * sinA + nz * cosA;
      const lon = Math.atan2(ox, oz);
      const lat = Math.asin(Math.max(-1, Math.min(1, ny)));
      const baseball = Math.cos(lon) >= 0;

      const light = Math.max(0, nx * -0.32 + ny * -0.42 + nz * 0.84);
      const shade = 0.32 + 0.74 * light;
      const rim = (1 - nz) ** 2.1;
      const spec = Math.max(0, nz * 0.92 - nx * 0.12 - ny * 0.28) ** 20;

      let rgb;
      if (baseball) {
        const marked = baseballStitch(ox, ny, oz);
        const base = marked ? RED : CREAM;
        rgb = base.map((channel) => channel * shade + (marked ? 0 : rim * 46) + spec * 80);
      } else {
        const marked = rib(lon, lat);
        const base = marked ? RIB : GOLD;
        rgb = base.map((channel) => channel * (marked ? 0.7 + shade * 0.35 : shade) + rim * (marked ? 8 : 28) + spec * 55);
      }

      const edge = Math.sqrt(dist2);
      const alpha = edge > 0.94 ? (1 - edge) / 0.06 : 1;
      data[index] = clampByte(rgb[0]);
      data[index + 1] = clampByte(rgb[1]);
      data[index + 2] = clampByte(rgb[2]);
      data[index + 3] = clampByte(alpha * 255);
    }
  }
  ctx.putImageData(image, 0, 0);
};

/**
 * Goldy's face: a ball that turns from a baseball into a basketball.
 * Reduced motion holds a split emblem instead of spinning.
 */
export default function GoldyAvatar({ size = 44, className = "" }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return undefined;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const px = Math.max(1, Math.round(size * dpr));
    canvas.width = px;
    canvas.height = px;

    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;

    const draw = (time) => {
      const angle = motion.matches ? Math.PI / 2 : ((time % TURN_MS) / TURN_MS) * Math.PI * 2;
      paint(ctx, px, angle);
      frame = motion.matches ? 0 : window.requestAnimationFrame(draw);
    };

    frame = window.requestAnimationFrame(draw);
    const onMotion = () => {
      window.cancelAnimationFrame(frame);
      frame = window.requestAnimationFrame(draw);
    };
    motion.addEventListener("change", onMotion);

    return () => {
      window.cancelAnimationFrame(frame);
      motion.removeEventListener("change", onMotion);
    };
  }, [size]);

  return (
    <canvas
      ref={canvasRef}
      className={className}
      style={{
        width: size,
        height: size,
        filter: "drop-shadow(0 2px 3px rgba(12, 10, 8, 0.38))",
      }}
      aria-hidden="true"
    />
  );
}
