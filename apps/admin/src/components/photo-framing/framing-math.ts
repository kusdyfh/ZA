/**
 * The arithmetic of moving and zooming a photo in its frame the way a hand
 * expects. A framing scales the photo about the frame's centre, then shifts
 * it, so the part of the photo under a point p of the frame is
 * (p − offset) / zoom. What zoom 1 is, and how far the photo may go, differ
 * from one kind of frame to another: those are its `FramingRules`.
 */

/** How a photo sits in its frame: `PhotoFraming` or `InstagramFraming` in @za/shared. */
export interface Framing {
  zoom: number;
  /** How far the photo is moved right (+) or left (−), in % of the frame's width. */
  offsetX: number;
  /** How far the photo is moved down (+) or up (−), in % of the frame's height. */
  offsetY: number;
}

export interface FramingRules {
  zoomMin: number;
  zoomMax: number;
  /** The zoom shown as 100%; the buttons and keys zoom by a share of it. */
  zoomUnit: number;
  /** A framing rounded, and kept within what this frame allows. */
  clamp: (framing: Framing) => Framing;
}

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
  framing: Framing,
  dx: number,
  dy: number,
  rules: FramingRules,
): Framing {
  return rules.clamp({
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
  framing: Framing,
  zoom: number,
  rules: FramingRules,
  focus: FramePoint = FRAME_CENTRE,
): Framing {
  return pinchFraming(framing, focus, focus, zoom / framing.zoom, rules);
}

/**
 * Where a two-finger gesture puts the photo: grown by how far the fingers
 * spread (`scale`), with the part of the photo that was between them at the
 * start (`startMid`) following them to where they are now (`mid`).
 */
export function pinchFraming(
  start: Framing,
  startMid: FramePoint,
  mid: FramePoint,
  scale: number,
  rules: FramingRules,
): Framing {
  const zoom = clampZoom(start.zoom * scale, rules);
  const ratio = zoom / start.zoom;
  return rules.clamp({
    zoom,
    offsetX: mid.x - (startMid.x - start.offsetX) * ratio,
    offsetY: mid.y - (startMid.y - start.offsetY) * ratio,
  });
}

/** A zoom within the frame's limits, not rounded (gestures build on it). */
export function clampZoom(
  zoom: number,
  { zoomMin, zoomMax }: Pick<FramingRules, 'zoomMin' | 'zoomMax'>,
): number {
  return Math.min(zoomMax, Math.max(zoomMin, zoom));
}

export function isSameFraming(a: Framing, b: Framing): boolean {
  return (
    a.zoom === b.zoom && a.offsetX === b.offsetX && a.offsetY === b.offsetY
  );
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
