import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { before, test } from 'node:test';

import type { Skia } from '@shopify/react-native-skia';

import { applyLook } from '../src/lib/looks.ts';

const require = createRequire(import.meta.url);
let skia: typeof Skia;
let source: Uint8Array;

before(async () => {
  // The same Skia engine as in the app, in its WebAssembly build.
  const canvasKit = await require('canvaskit-wasm/bin/full/canvaskit')();
  skia = require('@shopify/react-native-skia/lib/commonjs/skia/web').JsiSkApi(canvasKit);
  source = new Uint8Array(await readFile(new URL('./fixtures/page.jpg', import.meta.url)));
});

function decode(jpeg: Uint8Array) {
  const image = skia.Image.MakeImageFromEncoded(skia.Data.fromBytes(jpeg))!;
  const pixels = image.readPixels()!;
  const width = image.width();
  const at = (x: number, y: number) =>
    Array.from(pixels.slice((y * width + x) * 4, (y * width + x) * 4 + 3));
  return { width, height: image.height(), at };
}

// The fixture is a page with a shadow, dark text, a red stamp ring and a dark blue box.
const LIGHT_PAPER = [620, 60] as const;
const SHADED_PAPER = [620, 1700] as const;
const STAMP = [805, 1520] as const;
const BLUE_BOX = [300, 1520] as const;

test('grayscale removes color and keeps the size', () => {
  const page = decode(applyLook(skia, source, 'grayscale'));
  assert.deepEqual([page.width, page.height], [1240, 1754]);
  const [r, g, b] = page.at(...STAMP);
  assert.ok(Math.abs(r - g) < 4 && Math.abs(g - b) < 4, `${r},${g},${b}`);
});

test('black and white turns light and shaded paper white and keeps ink dark', () => {
  const page = decode(applyLook(skia, source, 'blackwhite'));
  assert.deepEqual([page.width, page.height], [1240, 1754]);
  assert.ok(page.at(...LIGHT_PAPER)[0] > 245);
  assert.ok(page.at(...SHADED_PAPER)[0] > 245);
  assert.ok(page.at(...STAMP)[0] < 40);
  assert.ok(page.at(...BLUE_BOX)[0] < 40);
});

test('rejects data that is not an image', () => {
  assert.throws(() => applyLook(skia, new Uint8Array([1, 2, 3]), 'grayscale'), /could not be read/);
});
