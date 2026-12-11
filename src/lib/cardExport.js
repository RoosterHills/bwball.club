import html2canvas from "html2canvas";
import { jsPDF } from "jspdf";

// Cards are captured from the full-resolution offscreen render (750×1050 front,
// 1050×750 back). At scale = 2, exports are 1500×2100 (front) and 2100×1500
// (back) — crisp 300-DPI print quality with zero graininess.
export async function captureCard(node, scale = 2) {
  if (!node) throw new Error("The card is still rendering");
  return html2canvas(node, {
    scale,
    useCORS: true,
    backgroundColor: null,
    logging: false,
  });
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
// (3 × 3) with subtle corner trim marks. Page 1 = Fronts, Page 2 = Backs.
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

// Rotate a landscape canvas 90deg clockwise into a portrait canvas so the
// 7:5 landscape back aligns 1:1 behind the 5:7 portrait front on a print sheet.
const rotate90Clockwise = (source) => {
  const rotated = document.createElement("canvas");
  rotated.width = source.height;
  rotated.height = source.width;
  const ctx = rotated.getContext("2d");
  ctx.translate(rotated.width, 0);
  ctx.rotate(Math.PI / 2);
  ctx.drawImage(source, 0, 0);
  return rotated;
};

export async function exportPrintSheet(frontNode, backNode, filename = "bwball-print-sheet.pdf") {
  const frontCanvas = await captureCard(frontNode, 2);
  const frontData = frontCanvas.toDataURL("image/png");
  let backData = null;
  if (backNode) {
    const rawBack = await captureCard(backNode, 2);
    const alignedBack = rawBack.width > rawBack.height ? rotate90Clockwise(rawBack) : rawBack;
    backData = alignedBack.toDataURL("image/png");
  }

  const pdf = new jsPDF({ orientation: "portrait", unit: "in", format: "letter" });
  const cardW = 2.5;
  const cardH = 3.5;
  const cols = 3;
  const rows = 3;
  const marginX = (8.5 - cols * cardW) / 2; // 0.5"
  const marginY = (11 - rows * cardH) / 2; // 0.25"

  const renderGrid = (imgData) => {
    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        const x = marginX + c * cardW;
        const y = marginY + r * cardH;
        pdf.addImage(imgData, "PNG", x, y, cardW, cardH);
        drawTrimMarks(pdf, x, y, cardW, cardH);
      }
    }
  };

  renderGrid(frontData);

  if (backData) {
    pdf.addPage("letter", "portrait");
    renderGrid(backData);
  }

  pdf.save(filename);
}