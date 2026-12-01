// The Nano rendering specification — the single coordinate system every card
// theme is expressed in. Nothing else in the app invents card geometry: themes
// declare Nano boxes (750 × 1050), and this module turns them into CSS.

export const NANO = {
  width: 750,
  height: 1050,
  dpi: 300,
  aspect: "5 / 7",
  label: "Nano · 750 × 1050 · 300 DPI",
};

// Layer order, bottom to top. The renderer paints in this order so an overlay
// frame always sits above the photo and below the printed data.
export const NANO_LAYERS = [
  { z: 1, key: "background", label: "Background image" },
  { z: 2, key: "photo", label: "Player photo" },
  { z: 3, key: "overlay", label: "Overlay frame" },
  { z: 4, key: "data", label: "Dynamic data" },
  { z: 5, key: "frameBreak", label: "Frame break" },
];

// Safe areas in Nano units. The crop engine frames the photo inside the area
// that matches its crop rule, so a pitching photo and a portrait both land well.
export const NANO_SAFE = {
  face: { key: "face", label: "Face", note: "Head and shoulders", box: { x: 205, y: 85, w: 340, h: 405 } },
  action: { key: "action", label: "Action", note: "Player mid-play", box: { x: 55, y: 35, w: 640, h: 615 } },
  full: { key: "full", label: "Full body", note: "Head to toe", box: { x: 40, y: 30, w: 670, h: 720 } },
};

export const CROPS = {
  headshot: { label: "Headshot", note: "Face and shoulders", safe: "face", scale: 1.62, shiftY: 8 },
  action: { label: "Action", note: "Player mid-play", safe: "action", scale: 1.1, shiftY: 1 },
  full: { label: "Full body", note: "Head to toe", safe: "full", scale: 1, shiftY: 0 },
};

export const cropFor = (key) => CROPS[key] || CROPS.action;

// The CSS transform that frames a photo inside its safe area.
export const cropTransform = (key) => {
  const crop = cropFor(key);
  return `scale(${crop.scale}) translateY(${crop.shiftY}%)`;
};

// A Nano box as percentages of the canvas — how geometry reaches CSS.
export const boxPct = (box) => ({
  x: (box.x / NANO.width) * 100,
  y: (box.y / NANO.height) * 100,
  w: (box.w / NANO.width) * 100,
  h: (box.h / NANO.height) * 100,
});

// Stacking for one layer.
export const layerStyle = (z) => ({ position: "absolute", inset: 0, zIndex: z });

// The coach's crop recommendation, read from the photo review it already returns.
export function recommendCrop(review = null) {
  const text = `${review?.verdict || ""} ${review?.advice || ""} ${review?.note || ""}`.toLowerCase();
  if (/headshot|portrait|close|face/.test(text) && !/too far|distant/.test(text)) return "headshot";
  if (/full body|head to toe|too far|distant|small in frame/.test(text)) return "full";
  return "action";
}