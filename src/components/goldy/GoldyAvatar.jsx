import { useEffect, useRef } from "react";

const TURN_MS = 7000;
const CREAM = [244, 236, 220];
const RED = [176, 36, 48];
const GOLD = [186, 124, 28];
const RIB = [14, 14, 16];

const clampByte = (n) => Math.max(0, Math.min(255, Math.round(n)));

const stitch = (lon, lat) => {
  const wave = 0.62 * Math.sin(lon * 2);
  const band = 0.1;
  const onCurve = Math.abs(lat - wave) < band || Math.abs(lat + wave) < band;
  if (!onCurve) return false;
  return Math.sin(lon * 16 + lat * 8) > -0.15;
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
        const marked = stitch(lon, lat);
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
