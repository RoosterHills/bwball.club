import html2canvas from "html2canvas";
import { jsPDF } from "jspdf";

// Wait for every <img> inside the capture node to finish loading & decoding so
// html2canvas always paints the full-resolution image, never a blurry placeholder.
async function waitForImages(node) {
  const imgs = Array.from(node.querySelectorAll("img"));
  await Promise.all(
    imgs.map((img) => {
      if (img.complete && img.naturalWidth > 0) {
        return typeof img.decode === "function" ? img.decode().catch(() => {}) : Promise.resolve();
      }
      return new Promise((resolve) => {
        const done = () => {
          img.removeEventListener("load", done);
          img.removeEventListener("error", done);
          resolve();
        };
        img.addEventListener("load", done);
        img.addEventListener("error", done);
      });
    })
  );
}

// Cards are captured from the full-resolution offscreen render (750×1050 front,
// 1050×750 back). At scale = 3, exports are 2250×3150 (front) and 3150×2250
// (back) — true 300+ DPI print quality at 2.5"×3.5".
export async function captureCard(node, scale = 3) {
  if (!node) throw new Error("The card is still rendering");
  await waitForImages(node);
  const canvas = await html2canvas(node, {
    scale,
    useCORS: true,
    allowTaint: false,
    backgroundColor: null,
    logging: false,
    imageTimeout: 15000,
  });
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
  }
  return canvas;
}

export const canvasToBlob = (canvas) =>
  new Promise((resolve) => canvas.toBlob((blob) => resolve(blob), "image/png"));

export function downloadCanvas(canvas, filename) {
  const link = document.createElement("a");
  link.download = filename;
  link.href = canvas.toDataURL("image/png");
  link.click();
}

// One file a family keeps: every card on the shelf, captured from the live
// render, one 5:7 page each.
export async function exportCardAlbum(nodes, filename) {
  const pages = [];
  for (const node of nodes) {
    const canvas = await captureCard(node, 3);
    pages.push(canvas.toDataURL("image/png"));
  }
  const pdf = new jsPDF({ orientation: "portrait", unit: "pt", format: [375, 525] });
  pages.forEach((data, index) => {
    if (index) pdf.addPage([375, 525], "portrait");
    pdf.addImage(data, "PNG", 0, 0, 375, 525);
  });
  pdf.save(filename);
}

export const fileFromCanvas = async (canvas, filename) => {
  const blob = await canvasToBlob(canvas);
  if (!blob) return null;
  return new File([blob], filename, { type: "image/png" });
};

// Printable 8.5" × 11" cardstock sheet: 9 standard 2.5" × 3.5" trading cards
// (3 × 3) with subtle corner trim marks.
// Page 1 = Fronts (cols 0, 1, 2).
// Page 2 = Landscape Backs rotated 90° clockwise into exact 2.5" × 3.5" portrait
// slots, with columns mirrored [2, 1, 0] for long-edge duplex printing.
const drawTrimMarks = (pdf, x, y, w, h) => {
  const len = 0.08;
  pdf.setDrawColor(165, 165, 165);
  pdf.setLineWidth(0.005);
  // Top-left
  pdf.line(x - len, y, x - 0.02, y);
  pdf.line(x, y - len, x, y - 0.02);
  // Top-right
  pdf.line(x + w + 0.02, y, x + w + len, y);
  pdf.line(x + w, y - len, x + w, y - 0.02);
  // Bottom-left
  pdf.line(x - len, y + h, x - 0.02, y + h);
  pdf.line(x, y + h + 0.02, x, y + h + len);
  // Bottom-right
  pdf.line(x + w + 0.02, y + h, x + w + len, y + h);
  pdf.line(x + w, y + h + 0.02, x + w, y + h + len);
};

// Rotate a landscape canvas (1050×750 aspect) 90° clockwise into a portrait
// canvas (750×1050 aspect) with high-quality image smoothing so every back fills
// its 2.5" × 3.5" PDF slot edge-to-edge with zero blank gaps.
const rotate90ClockwiseToPortrait = (source) => {
  const rotated = document.createElement("canvas");
  rotated.width = source.height;
  rotated.height = source.width;
  const ctx = rotated.getContext("2d");
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.translate(rotated.width, 0);
  ctx.rotate(Math.PI / 2);
  ctx.drawImage(source, 0, 0, source.width, source.height);
  return rotated;
};

export async function exportPrintSheet(frontNode, backNode, filename = "bwball-print-sheet.pdf") {
  const frontCanvas = await captureCard(frontNode, 3);
  const frontData = frontCanvas.toDataURL("image/png");

  let backData = null;
  if (backNode) {
    const rawBack = await captureCard(backNode, 3);
    const portraitBack = rotate90ClockwiseToPortrait(rawBack);
    backData = portraitBack.toDataURL("image/png");
  }

  const pdf = new jsPDF({ orientation: "portrait", unit: "in", format: "letter" });
  const cardW = 2.5;
  const cardH = 3.5;
  const cols = 3;
  const rows = 3;
  const marginX = (8.5 - cols * cardW) / 2; // 0.5"
  const marginY = (11 - rows * cardH) / 2; // 0.25"

  // Page 1: Fronts in normal column order [0, 1, 2]
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const x = marginX + c * cardW;
      const y = marginY + r * cardH;
      pdf.addImage(frontData, "PNG", x, y, cardW, cardH);
      drawTrimMarks(pdf, x, y, cardW, cardH);
    }
  }

  // Page 2: Rotated Landscape Backs in mirrored column order [2, 1, 0] for
  // long-edge duplex (double-sided) cardstock printing.
  if (backData) {
    pdf.addPage("letter", "portrait");
    const duplexCols = [2, 1, 0];
    for (let r = 0; r < rows; r += 1) {
      for (const c of duplexCols) {
        const x = marginX + c * cardW;
        const y = marginY + r * cardH;
        pdf.addImage(backData, "PNG", x, y, cardW, cardH);
        drawTrimMarks(pdf, x, y, cardW, cardH);
      }
    }
  }

  pdf.save(filename);
}
