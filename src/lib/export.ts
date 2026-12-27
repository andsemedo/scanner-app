import { Directory, File, Paths } from 'expo-file-system';
import { Asset, requestPermissionsAsync } from 'expo-media-library';
import * as Sharing from 'expo-sharing';

import { toFileName, type ScannedDocument } from './documents';
import { pageFile } from './library';
import { buildPdf } from './pdf';

/** An empty temporary folder, so files can carry the document's own name. */
function exportFolder(): Directory {
  const folder = new Directory(Paths.cache, 'export');
  if (folder.exists) folder.delete();
  folder.create({ intermediates: true });
  return folder;
}

function pdfBytes(doc: ScannedDocument): Promise<Uint8Array> {
  return buildPdf(
    doc.name,
    doc.pages.map((page) => ({
      width: page.width,
      height: page.height,
      read: () => pageFile(page).bytes(),
    }))
  );
}

export async function sharePdf(doc: ScannedDocument) {
  const file = new File(exportFolder(), `${toFileName(doc.name)}.pdf`);
  await file.write(await pdfBytes(doc));
  await Sharing.shareAsync(file.uri, {
    mimeType: 'application/pdf',
    UTI: 'com.adobe.pdf',
    dialogTitle: doc.name,
  });
}

/** Android only: saves the PDF in a folder the user picks. Returns false if they cancel. */
export async function savePdf(doc: ScannedDocument): Promise<boolean> {
  let folder: Directory;
  try {
    folder = await Directory.pickDirectoryAsync();
  } catch (error) {
    if (/cancel/i.test(String(error))) return false;
    throw error;
  }
  const bytes = await pdfBytes(doc);
  await folder.createFile(`${toFileName(doc.name)}.pdf`, 'application/pdf').write(bytes);
  return true;
}

/** Saves every page as a JPEG in the phone's photo gallery. */
export async function saveImages(doc: ScannedDocument) {
  const permission = await requestPermissionsAsync(true, ['photo']);
  if (!permission.granted) {
    throw new Error('Allow photo access for Scanner APP in your phone settings, then try again.');
  }
  const folder = exportFolder();
  for (const [index, page] of doc.pages.entries()) {
    const suffix = doc.pages.length > 1 ? ` ${index + 1}` : '';
    const file = new File(folder, `${toFileName(doc.name)}${suffix}.jpg`);
    await pageFile(page).copy(file);
    await Asset.create(file.uri);
  }
}

export async function shareImage(doc: ScannedDocument, pageIndex: number) {
  const file = new File(exportFolder(), `${toFileName(doc.name)} ${pageIndex + 1}.jpg`);
  await pageFile(doc.pages[pageIndex]).copy(file);
  await Sharing.shareAsync(file.uri, { mimeType: 'image/jpeg', UTI: 'public.jpeg' });
}
