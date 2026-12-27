import type { ImageFormat, Skia, SkImage, SkPaint } from '@shopify/react-native-skia';

import type { Look } from './documents';

// Values of Skia's enums. Importing them would load native code, which Node tests cannot do.
const JPEG = 3 as ImageFormat;
const CLAMP = 0;
const LINEAR = 1;
const NO_MIPMAPS = 0;

const GRAYSCALE_MATRIX = [
  0.299, 0.587, 0.114, 0, 0, 0.299, 0.587, 0.114, 0, 0, 0.299, 0.587, 0.114, 0, 0, 0, 0, 0, 1, 0,
];

// Compares each pixel with the paper around it, so shadows and uneven light turn white. The floor
// of 0.35 keeps large dark areas, such as photos and filled boxes, dark.
const BLACK_WHITE_SHADER = `
uniform shader page;
uniform shader paper;
half4 main(float2 p) {
  half ink = page.eval(p).r / max(paper.eval(p).r, 0.35);
  return half4(half3(smoothstep(0.70, 0.88, ink)), 1);
}`;

const PAPER_SCALE = 1 / 8;

type SkiaApi = typeof Skia;

function render(skia: SkiaApi, width: number, height: number, paint: SkPaint, image?: SkImage) {
  const surface = skia.Surface.MakeOffscreen(width, height);
  if (!surface) throw new Error('This image is too large to process.');
  const target = skia.XYWHRect(0, 0, width, height);
  if (image) {
    const source = skia.XYWHRect(0, 0, image.width(), image.height());
    surface.getCanvas().drawImageRect(image, source, target, paint);
  } else {
    surface.getCanvas().drawRect(target, paint);
  }
  surface.flush();
  // Copy out of graphics memory: another surface may not be able to read this one's texture.
  const result = surface.makeImageSnapshot().makeNonTextureImage();
  if (!result) throw new Error('This image could not be processed.');
  return result;
}

/** Turns a JPEG into a grayscale or black and white JPEG of the same size. */
export function applyLook(skia: SkiaApi, jpeg: Uint8Array, look: Exclude<Look, 'color'>): Uint8Array {
  const image = skia.Image.MakeImageFromEncoded(skia.Data.fromBytes(jpeg));
  if (!image) throw new Error('This page could not be read.');
  const width = image.width();
  const height = image.height();

  const grayPaint = skia.Paint();
  grayPaint.setColorFilter(skia.ColorFilter.MakeMatrix(GRAYSCALE_MATRIX));
  const gray = render(skia, width, height, grayPaint, image);
  if (look === 'grayscale') return gray.encodeToBytes(JPEG, 88);

  const smallWidth = Math.ceil(width * PAPER_SCALE);
  const smallHeight = Math.ceil(height * PAPER_SCALE);
  const blur = (Math.max(width, height) * PAPER_SCALE) / 50;
  const paperPaint = skia.Paint();
  paperPaint.setImageFilter(skia.ImageFilter.MakeBlur(blur, blur, CLAMP, null));
  const paper = render(skia, smallWidth, smallHeight, paperPaint, gray);

  const effect = skia.RuntimeEffect.Make(BLACK_WHITE_SHADER);
  if (!effect) throw new Error('This phone cannot create black and white pages.');
  const toFullSize = skia.Matrix();
  toFullSize.scale(width / smallWidth, height / smallHeight);
  const paint = skia.Paint();
  paint.setShader(
    effect.makeShaderWithChildren(
      [],
      [
        gray.makeShaderOptions(CLAMP, CLAMP, LINEAR, NO_MIPMAPS),
        paper.makeShaderOptions(CLAMP, CLAMP, LINEAR, NO_MIPMAPS, toFullSize),
      ]
    )
  );
  return render(skia, width, height, paint).encodeToBytes(JPEG, 88);
}
