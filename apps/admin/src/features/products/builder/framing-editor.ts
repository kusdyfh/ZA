import {
  clampPhotoFraming,
  PHOTO_ZOOM_MAX,
  PHOTO_ZOOM_MIN,
  type PhotoFraming,
} from '@za/shared';

/**
 * The arithmetic of the photo framing editor: moving and zooming a photo in
 * its frame the way a hand expects. A framing scales the photo about the
 * frame's centre, then shifts it (see `PhotoFraming` in @za/shared), so the
 * part of the photo under a point p of the frame is (p − offset) / zoom.
 * Every result is kept within the shared limits.
 */

/** A point of the frame in % of its size, from its centre: (−50, −50) is its top-left corner. */
export interface FramePoint {
  x: number;
  y: number;
}

export const FRAME_CENTRE: FramePoint = Object.freeze({ x: 0, y: 0 });

/** The frame point under the pointer at (clientX, clientY), for a frame at `rect`. */
export function framePoint(
  rect: { left: number; top: number; width: number; height: number },
  clientX: number,
  clientY: number,
): FramePoint {
  return {
    x: ((clientX - rect.left) / rect.width - 0.5) * 100,
    y: ((clientY - rect.top) / rect.height - 0.5) * 100,
  };
}

/** The framing moved right by `dx` and down by `dy`, in % of the frame. */
export function moveFraming(
  framing: PhotoFraming,
  dx: number,
  dy: number,
): PhotoFraming {
  return clampPhotoFraming({
    zoom: framing.zoom,
    offsetX: framing.offsetX + dx,
    offsetY: framing.offsetY + dy,
  });
}

/**
 * The framing at another zoom, with the part of the photo at `focus` (the
 * pointer, or the frame's centre) staying where it is.
 */
export function zoomFraming(
  framing: PhotoFraming,
  zoom: number,
  focus: FramePoint = FRAME_CENTRE,
): PhotoFraming {
  return pinchFraming(framing, focus, focus, zoom / framing.zoom);
}

/**
 * Where a two-finger gesture puts the photo: grown by how far the fingers
 * spread (`scale`), with the part of the photo that was between them at the
 * start (`startMid`) following them to where they are now (`mid`).
 */
export function pinchFraming(
  start: PhotoFraming,
  startMid: FramePoint,
  mid: FramePoint,
  scale: number,
): PhotoFraming {
  const zoom = clampZoom(start.zoom * scale);
  const ratio = zoom / start.zoom;
  return clampPhotoFraming({
    zoom,
    offsetX: mid.x - (startMid.x - start.offsetX) * ratio,
    offsetY: mid.y - (startMid.y - start.offsetY) * ratio,
  });
}

/** A zoom within the shared limits, not rounded (gestures build on it). */
export function clampZoom(zoom: number): number {
  return Math.min(PHOTO_ZOOM_MAX, Math.max(PHOTO_ZOOM_MIN, zoom));
}

/** How much a mouse wheel or trackpad scroll zooms: a usual wheel notch (100 px) is about 20%. */
export function wheelZoomFactor(deltaPixels: number): number {
  return Math.exp(-deltaPixels * 0.002);
}

/** A wheel event's scroll in pixels, whatever unit the browser reported it in. */
export function wheelDeltaPixels(
  deltaY: number,
  deltaMode: number,
  pageHeight: number,
): number {
  if (deltaMode === 1) return deltaY * 16; // lines
  if (deltaMode === 2) return deltaY * pageHeight; // pages
  return deltaY;
}
