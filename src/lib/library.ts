import { Skia } from '@shopify/react-native-skia';
import { Directory, File, Paths } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { useSyncExternalStore } from 'react';

import {
  defaultName,
  movePage as movePageInList,
  parseLibrary,
  serializeLibrary,
  type Look,
  type Page,
  type ScannedDocument,
} from './documents';
import { applyLook } from './looks';

// Long side in pixels: about 250 dpi on A4, sharp enough to print and small enough to email.
const MAX_SIDE = 2900;

const root = new Directory(Paths.document, 'library');
const pagesFolder = new Directory(root, 'pages');
const indexFile = new File(root, 'library.json');
const indexDraft = new File(root, 'library.next.json');

let documents: ScannedDocument[] = load();
const listeners = new Set<() => void>();

function load(): ScannedDocument[] {
  pagesFolder.create({ intermediates: true, idempotent: true });
  if (!indexFile.exists) return [];
  try {
    return parseLibrary(indexFile.textSync());
  } catch {
    // Keep the unreadable file so that its scans can still be recovered.
    indexFile.copySync(new File(root, `library.unreadable-${Date.now()}.json`));
    return [];
  }
}

function commit(next: ScannedDocument[]) {
  // Write to a second file first, so a crash part way cannot damage the saved library.
  indexDraft.writeSync(serializeLibrary(next));
  indexDraft.copySync(indexFile, { overwrite: true });
  documents = next;
  listeners.forEach((listener) => listener());
}

function update(id: string, change: (doc: ScannedDocument) => Partial<ScannedDocument>) {
  commit(
    documents.map((doc) =>
      doc.id === id ? { ...doc, ...change(doc), updatedAt: Date.now() } : doc
    )
  );
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useDocuments(): ScannedDocument[] {
  return useSyncExternalStore(subscribe, () => documents);
}

export function getDocument(id: string): ScannedDocument | undefined {
  return documents.find((doc) => doc.id === id);
}

export function pageFile(page: Page): File {
  return new File(pagesFolder, page.file);
}

const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;

/** Copies an image into the library as an upright JPEG of a sensible size. */
async function storeImage(uri: string, rotation = 0): Promise<Page> {
  let image = await ImageManipulator.manipulate(uri).renderAsync();
  const scale = MAX_SIDE / Math.max(image.width, image.height);
  if (scale < 1 || rotation) {
    const edit = ImageManipulator.manipulate(image);
    if (scale < 1) edit.resize({ width: Math.round(image.width * scale) });
    if (rotation) edit.rotate(rotation);
    image = await edit.renderAsync();
  }
  const saved = await image.saveAsync({ format: SaveFormat.JPEG, compress: 0.9 });
  const id = newId();
  const file = `${id}.jpg`;
  await new File(saved.uri).move(new File(pagesFolder, file));
  return { id, file, original: file, look: 'color', width: saved.width, height: saved.height };
}

/** Returns the page with another look. Always starts from the original, so nothing is lost. */
async function withLook(page: Page, look: Look): Promise<Page> {
  if (look === 'color') return { ...page, look, file: page.original };
  const original = await new File(pagesFolder, page.original).bytes();
  const file = `${newId()}.jpg`;
  await new File(pagesFolder, file).write(applyLook(Skia, original, look));
  return { ...page, look, file };
}

async function storeImages(uris: string[]): Promise<Page[]> {
  const pages: Page[] = [];
  try {
    // One at a time: full-size photos would use too much memory together.
    for (const uri of uris) pages.push(await storeImage(uri));
  } catch (error) {
    removeFiles(pages);
    throw error;
  }
  return pages;
}

function deleteFile(name: string) {
  const file = new File(pagesFolder, name);
  if (file.exists) file.delete();
}

function removeFiles(pages: Page[]) {
  for (const page of pages) {
    for (const name of new Set([page.file, page.original])) deleteFile(name);
  }
}

export async function createDocument(imageUris: string[]): Promise<string> {
  const pages = await storeImages(imageUris);
  const now = new Date();
  const doc = {
    id: newId(),
    name: defaultName(now),
    createdAt: now.getTime(),
    updatedAt: now.getTime(),
    pages,
  };
  commit([doc, ...documents]);
  return doc.id;
}

export async function addPages(id: string, imageUris: string[]) {
  const pages = await storeImages(imageUris);
  update(id, (doc) => ({ pages: [...doc.pages, ...pages] }));
}

export function renameDocument(id: string, name: string) {
  const trimmed = name.trim();
  if (trimmed) update(id, () => ({ name: trimmed }));
}

export function deleteDocument(id: string) {
  const doc = getDocument(id);
  if (!doc) return;
  commit(documents.filter((other) => other.id !== id));
  removeFiles(doc.pages);
}

export function deletePage(id: string, page: Page) {
  update(id, (doc) => ({ pages: doc.pages.filter((other) => other.id !== page.id) }));
  removeFiles([page]);
}

export function movePage(id: string, page: Page, offset: -1 | 1) {
  update(id, (doc) => ({ pages: movePageInList(doc.pages, page.id, offset) }));
}

function replacePage(id: string, page: Page) {
  update(id, (doc) => ({
    pages: doc.pages.map((other) => (other.id === page.id ? page : other)),
  }));
}

export async function rotatePage(id: string, page: Page) {
  // New files, because the image view caches by file name.
  const rotated = await storeImage(new File(pagesFolder, page.original).uri, 90);
  replacePage(id, { ...(await withLook(rotated, page.look)), id: page.id });
  removeFiles([page]);
}

export async function setLook(id: string, pages: Page[], look: Look) {
  for (const page of pages) {
    if (page.look === look) continue;
    replacePage(id, await withLook(page, look));
    if (page.file !== page.original) deleteFile(page.file);
  }
}
