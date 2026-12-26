import { clampPhotoFraming, PHOTO_ZOOM_MAX, PHOTO_ZOOM_MIN } from '@za/shared';
import {
  clampZoom,
  framePoint,
  moveFraming,
  pinchFraming,
  wheelDeltaPixels,
  wheelZoomFactor,
  zoomFraming,
  type FramingRules,
} from './framing-math';

/** A product photo's: half to three times the whole photo. */
const rules: FramingRules = {
  zoomMin: PHOTO_ZOOM_MIN,
  zoomMax: PHOTO_ZOOM_MAX,
  zoomUnit: 1,
  clamp: clampPhotoFraming,
};
const whole = { zoom: 1, offsetX: 0, offsetY: 0 };

describe('moving and zooming a photo in its frame', () => {
  it('finds the frame point under the pointer, from the centre, in % of the frame', () => {
    const rect = { left: 100, top: 50, width: 300, height: 400 };
    expect(framePoint(rect, 250, 250)).toEqual({ x: 0, y: 0 });
    expect(framePoint(rect, 100, 50)).toEqual({ x: -50, y: -50 });
    expect(framePoint(rect, 325, 350)).toEqual({ x: 25, y: 25 });
  });

  it('moves the photo, never so far that its centre leaves the frame', () => {
    expect(moveFraming(whole, 12.34, -5, rules)).toEqual({
      zoom: 1,
      offsetX: 12.3,
      offsetY: -5,
    });
    expect(moveFraming(whole, 80, -70, rules)).toEqual({
      zoom: 1,
      offsetX: 50,
      offsetY: -50,
    });
  });

  it('lets a zoomed-in photo move until its edge meets the frame', () => {
    expect(
      moveFraming({ zoom: 3, offsetX: 0, offsetY: 0 }, 150, -150, rules),
    ).toEqual({
      zoom: 3,
      offsetX: 100,
      offsetY: -100,
    });
  });

  it('zooms about the frame centre, keeping what is there in place', () => {
    expect(
      zoomFraming({ zoom: 1, offsetX: 10, offsetY: -4 }, 2, rules),
    ).toEqual({
      zoom: 2,
      offsetX: 20,
      offsetY: -8,
    });
  });

  it('zooms about the pointer, keeping the part of the photo under it still', () => {
    const before = { zoom: 1, offsetX: 0, offsetY: 0 };
    const pointer = { x: 20, y: -30 };
    const after = zoomFraming(before, 2, rules, pointer);
    // The photo point under the pointer, (pointer − offset) / zoom, is unchanged.
    expect((pointer.x - after.offsetX) / after.zoom).toBeCloseTo(
      (pointer.x - before.offsetX) / before.zoom,
    );
    expect((pointer.y - after.offsetY) / after.zoom).toBeCloseTo(
      (pointer.y - before.offsetY) / before.zoom,
    );
  });

  it('keeps the zoom between half and three times the whole photo', () => {
    expect(zoomFraming(whole, 10, rules).zoom).toBe(3);
    expect(zoomFraming(whole, 0.1, rules).zoom).toBe(0.5);
    expect(clampZoom(3.2, rules)).toBe(3);
    expect(clampZoom(0.2, rules)).toBe(0.5);
    expect(clampZoom(1.234, rules)).toBe(1.234);
  });

  it('pinches: grows by the fingers spreading, and follows them as they move', () => {
    const start = { zoom: 1, offsetX: 0, offsetY: 0 };
    // Fingers spread to twice as far apart around the centre, and drift 10% right.
    expect(
      pinchFraming(start, { x: 0, y: 0 }, { x: 10, y: 0 }, 2, rules),
    ).toEqual({
      zoom: 2,
      offsetX: 10,
      offsetY: 0,
    });
  });

  it('zooms about 20% per wheel notch, in or out, whatever unit the wheel reports', () => {
    expect(wheelZoomFactor(100)).toBeCloseTo(0.82, 2);
    expect(wheelZoomFactor(-100)).toBeCloseTo(1.22, 2);
    expect(wheelDeltaPixels(3, 1, 800)).toBe(48);
    expect(wheelDeltaPixels(1, 2, 800)).toBe(800);
    expect(wheelDeltaPixels(53, 0, 800)).toBe(53);
  });
});
