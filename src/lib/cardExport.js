import html2canvas from "html2canvas";

// Cards are captured from the live render, so every export matches exactly what
// the family approved on screen. Scale sets the output size: 1 is the mobile
// share file, 3 the full PNG, 4 the print file.
export async function captureCard(node, scale = 3) {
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

export const fileFromCanvas = async (canvas, filename) => {
  const blob = await canvasToBlob(canvas);
  if (!blob) return null;
  return new File([blob], filename, { type: "image/png" });
};