import { appError } from '../../data/errors.js';
import { boxToPixels, fitWithin, rotatedSize } from './geometry.js';

// What happens to a bill photo before anything leaves the browser:
//   1. decodePhoto:  check type, file size and dimensions; decode (camera rotation applied)
//   2. the owner covers personal details in PhotoEditor
//   3. exportCovered: draw the photo, paint opaque covers INTO the pixels, re-encode as a fresh
//      JPEG. Re-encoding drops EXIF and other metadata (GPS, device). Covers are never a CSS layer
//      or a blur that could be undone.
// Only the exported JPEG is uploaded. The original stays in memory while the editor is open and
// is released afterwards; it is never uploaded or written to browser storage.

export const PHOTO_LIMITS = {
  types: ['image/jpeg', 'image/png'],
  maxInputBytes: 15 * 1024 * 1024,
  minShortSide: 400, // smaller photos are rarely readable
  maxPixels: 50_000_000, // ~ 8000 x 6000; larger photos can exhaust phone memory
  exportMaxSide: 2000, // keeps the bill number and amount readable, also on long receipts
  maxOutputBytes: 900 * 1024, // the bucket allows 1 MB
};

export function checkPhotoFile(file) {
  if (!file) return 'photo.unreadable';
  if (!PHOTO_LIMITS.types.includes(file.type)) return 'photo.type';
  if (file.size > PHOTO_LIMITS.maxInputBytes) return 'photo.too_large';
  return null;
}

// Returns { source, width, height, release } where source can be drawn on a canvas.
// `reopening` is for adding covers to a photo this pipeline already exported (it may be narrower
// than minShortSide after shrinking a long receipt).
export async function decodePhoto(file, { reopening = false } = {}) {
  const problem = checkPhotoFile(file);
  if (problem) throw appError(problem);

  let photo;
  try {
    if (typeof createImageBitmap === 'function') {
      const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
      photo = { source: bitmap, width: bitmap.width, height: bitmap.height, release: () => bitmap.close() };
    } else {
      photo = await decodeWithImage(file);
    }
  } catch {
    throw appError('photo.unreadable');
  }

  if (!reopening && Math.min(photo.width, photo.height) < PHOTO_LIMITS.minShortSide) {
    photo.release();
    throw appError('photo.too_small');
  }
  if (photo.width * photo.height > PHOTO_LIMITS.maxPixels) {
    photo.release();
    throw appError('photo.too_big_dimensions');
  }
  return photo;
}

function decodeWithImage(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      URL.revokeObjectURL(url);
      resolve({ source: image, width: image.naturalWidth, height: image.naturalHeight, release: () => { image.src = ''; } });
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('decode failed'));
    };
    image.src = url;
  });
}

// Draws the rotated photo and its covers onto the canvas at the given size.
// Used for the editor's preview and for the export, so what the owner sees is what is exported.
export function paintCovered(canvas, photo, { rotation, boxes, width, height, outline = null }) {
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  ctx.save();
  ctx.fillStyle = '#ffffff'; // transparent PNGs would turn black in JPEG
  ctx.fillRect(0, 0, width, height);
  ctx.translate(width / 2, height / 2);
  ctx.rotate((rotation * Math.PI) / 180);
  const drawWidth = rotation % 180 === 0 ? width : height;
  const drawHeight = rotation % 180 === 0 ? height : width;
  ctx.drawImage(photo.source, -drawWidth / 2, -drawHeight / 2, drawWidth, drawHeight);
  ctx.restore();

  ctx.fillStyle = '#000000';
  for (const box of boxes) {
    const px = boxToPixels(box, width, height);
    ctx.fillRect(px.x, px.y, px.w, px.h);
  }
  if (outline) {
    const px = boxToPixels(outline, width, height);
    ctx.strokeStyle = '#f5b301';
    ctx.lineWidth = Math.max(2, Math.round(width / 300));
    ctx.strokeRect(px.x, px.y, px.w, px.h);
  }
}

const toBlob = (canvas, quality) => new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality));

// The covered photo as a new JPEG of at most PHOTO_LIMITS.maxOutputBytes. Lowers quality first,
// then size, so text stays as sharp as the limit allows.
export async function exportCovered(photo, { rotation, boxes }) {
  const turned = rotatedSize(photo.width, photo.height, rotation);
  const canvas = document.createElement('canvas');
  try {
    let maxSide = PHOTO_LIMITS.exportMaxSide;
    for (let round = 0; round < 4; round += 1) {
      const size = fitWithin(turned.width, turned.height, maxSide);
      paintCovered(canvas, photo, { rotation, boxes, ...size });
      for (const quality of [0.85, 0.75, 0.65]) {
        const blob = await toBlob(canvas, quality);
        if (blob && blob.size <= PHOTO_LIMITS.maxOutputBytes) return blob;
      }
      maxSide = Math.round(maxSide * 0.8);
    }
  } finally {
    canvas.width = 0;
    canvas.height = 0;
  }
  throw appError('photo.export_failed');
}
