// Pure data model for the document library: no native code, so it can be tested in Node.

export type Look = 'color' | 'grayscale' | 'blackwhite';

/** `file` is what the user sees. `original` is the untouched scan, so a look can be undone. */
export type Page = {
  id: string;
  file: string;
  original: string;
  look: Look;
  width: number;
  height: number;
};

export type ScannedDocument = {
  id: string;
  name: string;
  createdAt: number;
  updatedAt: number;
  pages: Page[];
};

const pad = (n: number) => String(n).padStart(2, '0');

export function defaultName(now: Date): string {
  const date = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  return `Scan ${date} ${pad(now.getHours())}.${pad(now.getMinutes())}`;
}

/** Makes a document name safe to use as a file name on Android, iOS and Windows. */
export function toFileName(name: string): string {
  const cleaned = name
    // eslint-disable-next-line no-control-regex
    .replace(/[\\/:*?"<>|#%\u0000-\u001f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^\.+|\.+$/g, '')
    .trim();
  return Array.from(cleaned).slice(0, 80).join('').trim() || 'Scan';
}

export function movePage(pages: Page[], pageId: string, offset: -1 | 1): Page[] {
  const from = pages.findIndex((page) => page.id === pageId);
  const to = from + offset;
  if (from < 0 || to < 0 || to >= pages.length) return pages;
  const next = [...pages];
  [next[from], next[to]] = [next[to], next[from]];
  return next;
}

export function searchDocuments(documents: ScannedDocument[], query: string): ScannedDocument[] {
  const needle = query.trim().toLowerCase();
  const matches = needle
    ? documents.filter((doc) => doc.name.toLowerCase().includes(needle))
    : documents;
  return [...matches].sort((a, b) => b.updatedAt - a.updatedAt);
}

/** Reads the saved library, or throws if the text is not a library. */
export function parseLibrary(text: string): ScannedDocument[] {
  const data = JSON.parse(text);
  if (data?.version !== 1 || !Array.isArray(data.documents)) {
    throw new Error('Unrecognized library file');
  }
  return data.documents;
}

export function serializeLibrary(documents: ScannedDocument[]): string {
  return JSON.stringify({ version: 1, documents });
}
