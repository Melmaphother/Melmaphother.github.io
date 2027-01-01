import { readFileSync } from 'node:fs';
import { imageSize } from 'image-size';

export function imageDimensions(filename) {
  try {
    const { width, height, orientation } = imageSize(readFileSync(filename));
    if (width && height) {
      return orientation >= 5 && orientation <= 8 ? { width: height, height: width } : { width, height };
    }
  } catch {
    // Images without intrinsic dimensions can still be rendered.
  }
  return {};
}
