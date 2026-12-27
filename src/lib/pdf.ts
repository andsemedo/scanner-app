import { PDFDocument } from 'pdf-lib';

export type PdfImage = { read: () => Promise<Uint8Array>; width: number; height: number };

// A4 in PDF points.
const A4_SHORT = 595.28;
const A4_LONG = 841.89;

/** Pages keep the scan's own shape and are as wide as an A4 sheet, so nothing is cropped or padded. */
export function pageSize(width: number, height: number): [number, number] {
  const pageWidth = width > height ? A4_LONG : A4_SHORT;
  return [pageWidth, (pageWidth * height) / width];
}

/** Puts one JPEG on each page. The JPEG data is embedded as is, so there is no quality loss. */
export async function buildPdf(title: string, images: PdfImage[]): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  pdf.setTitle(title);
  pdf.setCreator('Scanner APP');
  for (const image of images) {
    const jpeg = await pdf.embedJpg(await image.read());
    const [width, height] = pageSize(image.width, image.height);
    pdf.addPage([width, height]).drawImage(jpeg, { x: 0, y: 0, width, height });
  }
  return pdf.save();
}
