import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  defaultName,
  movePage,
  parseLibrary,
  searchDocuments,
  serializeLibrary,
  toFileName,
  type Page,
  type ScannedDocument,
} from '../src/lib/documents.ts';

const page = (id: string): Page => ({
  id,
  file: `${id}.jpg`,
  original: `${id}.jpg`,
  look: 'color',
  width: 100,
  height: 200,
});
const doc = (name: string, updatedAt: number): ScannedDocument => ({
  id: name,
  name,
  createdAt: 0,
  updatedAt,
  pages: [page('a')],
});

test('names a new document by local date and time', () => {
  assert.equal(defaultName(new Date(2026, 0, 5, 9, 7)), 'Scan 2026-01-05 09.07');
});

test('makes safe file names', () => {
  assert.equal(toFileName('Bill: 12/2026?'), 'Bill 12 2026');
  assert.equal(toFileName('  Caf\u00e9 \u00e7a  '), 'Caf\u00e9 \u00e7a');
  assert.equal(toFileName('../..'), 'Scan');
  assert.equal(toFileName('???'), 'Scan');
  assert.equal(toFileName('x'.repeat(200)).length, 80);
});

test('moves pages and ignores moves past either end', () => {
  const pages = [page('a'), page('b'), page('c')];
  const ids = (list: Page[]) => list.map((p) => p.id).join('');
  assert.equal(ids(movePage(pages, 'b', -1)), 'bac');
  assert.equal(ids(movePage(pages, 'b', 1)), 'acb');
  assert.equal(ids(movePage(pages, 'a', -1)), 'abc');
  assert.equal(ids(movePage(pages, 'c', 1)), 'abc');
  assert.equal(ids(movePage(pages, 'missing', 1)), 'abc');
});

test('searches by name, newest first', () => {
  const documents = [doc('Old bill', 1), doc('Letter', 2), doc('New BILL', 3)];
  assert.deepEqual(searchDocuments(documents, ' bill ').map((d) => d.name), ['New BILL', 'Old bill']);
  assert.equal(searchDocuments(documents, '').length, 3);
});

test('saves and reads the library, and rejects anything else', () => {
  const documents = [doc('A', 1)];
  assert.deepEqual(parseLibrary(serializeLibrary(documents)), documents);
  assert.throws(() => parseLibrary('{"version":1'));
  assert.throws(() => parseLibrary('[]'));
});
