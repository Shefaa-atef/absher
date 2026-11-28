// Geometry for covering parts of a bill photo. Pure functions, tested in geometry.test.js.
//
// Cover boxes are stored as fractions (0..1) of the photo as it is currently shown, i.e. after
// rotation: { x, y, w, h }. That keeps them independent of screen size and export size.

export const MIN_BOX = 0.01; // ignore accidental taps smaller than 1% of the photo

const clamp01 = (value) => Math.min(1, Math.max(0, value));

// Width and height after rotating by 0, 90, 180 or 270 degrees.
export function rotatedSize(width, height, rotation) {
  return rotation % 180 === 0 ? { width, height } : { width: height, height: width };
}

// The box between two points (any drag direction), kept inside the photo.
export function boxFromPoints(a, b) {
  const x1 = clamp01(Math.min(a.x, b.x));
  const y1 = clamp01(Math.min(a.y, b.y));
  const x2 = clamp01(Math.max(a.x, b.x));
  const y2 = clamp01(Math.max(a.y, b.y));
  return { x: x1, y: y1, w: x2 - x1, h: y2 - y1 };
}

export const isUsableBox = (box) => box.w >= MIN_BOX && box.h >= MIN_BOX;

// Keeps a moved or resized box inside the photo, with a minimum size.
export function clampBox(box) {
  const w = Math.min(1, Math.max(MIN_BOX, box.w));
  const h = Math.min(1, Math.max(MIN_BOX, box.h));
  return { x: Math.min(1 - w, Math.max(0, box.x)), y: Math.min(1 - h, Math.max(0, box.y)), w, h };
}

// Where a box ends up when the photo turns 90° clockwise, so covers stay on the same spot.
export function rotateBoxClockwise(box) {
  return { x: 1 - (box.y + box.h), y: box.x, w: box.h, h: box.w };
}

// Pixel rectangle for drawing. Rounds outward, so a cover never leaves a sliver uncovered.
export function boxToPixels(box, width, height) {
  const left = Math.floor(box.x * width);
  const top = Math.floor(box.y * height);
  const right = Math.ceil((box.x + box.w) * width);
  const bottom = Math.ceil((box.y + box.h) * height);
  return { x: left, y: top, w: Math.max(1, right - left), h: Math.max(1, bottom - top) };
}

// Size that fits within maxSide on the longer edge, never upscaled.
export function fitWithin(width, height, maxSide) {
  const scale = Math.min(1, maxSide / Math.max(width, height));
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}
