import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { boxFromPoints, boxToPixels, clampBox, fitWithin, isUsableBox, rotateBoxClockwise, rotatedSize } from './geometry.js';

const close = (actual, expected) => {
  for (const key of Object.keys(expected)) assert.ok(Math.abs(actual[key] - expected[key]) < 1e-9, `${key}: ${actual[key]} vs ${expected[key]}`);
};

describe('cover boxes', () => {
  it('work in any drag direction and stay inside the photo', () => {
    close(boxFromPoints({ x: 0.6, y: 0.5 }, { x: 0.2, y: 0.1 }), { x: 0.2, y: 0.1, w: 0.4, h: 0.4 });
    close(boxFromPoints({ x: -0.2, y: 0.9 }, { x: 0.3, y: 1.4 }), { x: 0, y: 0.9, w: 0.3, h: 0.1 });
  });

  it('ignore taps that are too small', () => {
    assert.equal(isUsableBox(boxFromPoints({ x: 0.5, y: 0.5 }, { x: 0.503, y: 0.6 })), false);
    assert.equal(isUsableBox(boxFromPoints({ x: 0.5, y: 0.5 }, { x: 0.6, y: 0.6 })), true);
  });

  it('are kept inside the photo when moved', () => {
    close(clampBox({ x: 0.9, y: -0.2, w: 0.3, h: 0.2 }), { x: 0.7, y: 0, w: 0.3, h: 0.2 });
  });

  it('follow the photo when it turns, and come back after four turns', () => {
    const box = { x: 0.1, y: 0.2, w: 0.3, h: 0.1 };
    close(rotateBoxClockwise(box), { x: 0.7, y: 0.1, w: 0.1, h: 0.3 });
    close(rotateBoxClockwise(rotateBoxClockwise(rotateBoxClockwise(rotateBoxClockwise(box)))), box);
  });

  it('cover the same pixels after a turn', () => {
    // A 400x200 photo with a cover on its top-left 100x50 corner. Turned clockwise it is 200x400,
    // and that corner is now the top-right 50x100.
    const box = { x: 0, y: 0, w: 0.25, h: 0.25 };
    const turned = rotateBoxClockwise(box);
    const { width, height } = rotatedSize(400, 200, 90);
    assert.deepEqual(boxToPixels(turned, width, height), { x: 150, y: 0, w: 50, h: 100 });
  });

  it('round outward so no sliver is left uncovered', () => {
    assert.deepEqual(boxToPixels({ x: 0.125, y: 0.125, w: 0.25, h: 0.25 }, 1000, 1000), { x: 125, y: 125, w: 250, h: 250 });
    assert.deepEqual(boxToPixels({ x: 0.1005, y: 0.125, w: 0.2, h: 0.25 }, 1000, 1000), { x: 100, y: 125, w: 201, h: 250 });
  });
});

describe('sizes', () => {
  it('swap width and height on quarter turns', () => {
    assert.deepEqual(rotatedSize(400, 300, 90), { width: 300, height: 400 });
    assert.deepEqual(rotatedSize(400, 300, 180), { width: 400, height: 300 });
  });

  it('shrink to the longest side without upscaling', () => {
    assert.deepEqual(fitWithin(4000, 3000, 1600), { width: 1600, height: 1200 });
    assert.deepEqual(fitWithin(800, 600, 1600), { width: 800, height: 600 });
  });
});
