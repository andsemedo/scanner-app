import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';

import { PDFDocument } from 'pdf-lib';

import { buildPdf, pageSize } from '../src/lib/pdf.ts';

const read = async () =>
  new Uint8Array(await readFile(new URL('./fixtures/page.jpg', import.meta.url)));

test('keeps the shape of the scan at A4 width', () => {
  assert.deepEqual(pageSize(1000, 2000), [595.28, 1190.56]);
  assert.deepEqual(pageSize(2000, 1000), [841.89, 420.945]);
});

test('puts every image on its own page without recompressing it', async () => {
  const image = { read, width: 1240, height: 1754 };
  const bytes = await buildPdf('Contrato n\u00ba 1', [image, image, image]);
  const pdf = await PDFDocument.load(bytes);
  assert.equal(pdf.getPageCount(), 3);
  assert.equal(pdf.getTitle(), 'Contrato n\u00ba 1');
  assert.equal(Math.round(pdf.getPage(0).getHeight()), 842);
  assert.ok(bytes.length > 3 * (await read()).length);
});
