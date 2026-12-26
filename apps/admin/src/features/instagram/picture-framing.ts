import {
  INSTAGRAM_OFFSET_LIMIT,
  INSTAGRAM_ZOOM_MAX,
  INSTAGRAM_ZOOM_MIN,
  type InstagramFraming,
} from '@za/shared';
import {
  clampZoom,
  type FramingRules,
} from '@/components/photo-framing/framing-math';

/** A picture's own width and height, in pixels. */
export interface PictureSize {
  width: number;
  height: number;
}

export interface PictureFramingRules extends FramingRules {
  /** The picture filling the square, from its middle: how it shows until it is moved or zoomed. */
  fill: InstagramFraming;
  /** All of the picture, in the middle of the square. */
  whole: InstagramFraming;
}

/** How close a picture can be zoomed, in times the zoom that fills the square. */
const CLOSEST_ZOOM = 3;

const API_LIMITS = { zoomMin: INSTAGRAM_ZOOM_MIN, zoomMax: INSTAGRAM_ZOOM_MAX };

/**
 * How a picture of this size may sit in its square. It zooms from showing
 * whole to three times as close as it takes to fill the square, which is its
 * 100%. A side longer than the square always reaches across it, so moving
 * the picture never leaves a gap; a shorter side stays in the middle.
 */
export function pictureFramingRules({
  width,
  height,
}: PictureSize): PictureFramingRules {
  // Its width for each unit of its height. A zoom is the picture's width in squares.
  const shape = width / height;
  // Rounded so that filling never falls short of an edge, nor "whole" hides one.
  const fillZoom = clampZoom(roundUp(Math.max(1, shape), 100), API_LIMITS);
  const wholeZoom = clampZoom(roundDown(Math.min(1, shape), 100), API_LIMITS);
  const limits = {
    zoomMin: wholeZoom,
    zoomMax: clampZoom(round(fillZoom * CLOSEST_ZOOM, 100), API_LIMITS),
  };
  return {
    ...limits,
    zoomUnit: fillZoom,
    fill: { zoom: fillZoom, offsetX: 0, offsetY: 0 },
    whole: { zoom: wholeZoom, offsetX: 0, offsetY: 0 },
    clamp: (framing) => {
      const zoom = round(clampZoom(framing.zoom, limits), 100);
      return {
        zoom,
        offsetX: keepAcross(framing.offsetX, zoom * 100),
        offsetY: keepAcross(framing.offsetY, (zoom / shape) * 100),
      };
    },
  };
}

/** The offset kept so that a side this long, in % of the square, reaches across it, or stays in its middle. */
function keepAcross(offset: number, length: number): number {
  const furthest = Math.min(
    INSTAGRAM_OFFSET_LIMIT,
    roundDown(Math.max(0, (length - 100) / 2), 10),
  );
  // + 0: never −0.
  return round(Math.min(furthest, Math.max(-furthest, offset)), 10) + 0;
}

// Each to a whole number of `parts` of 1. A sliver is let through, so that
// what should be exact but comes out as 34.99999999999999 still is.
const SLIVER = 1e-6;

function round(value: number, parts: number): number {
  return Math.round(value * parts) / parts;
}

function roundUp(value: number, parts: number): number {
  return Math.ceil(value * parts - SLIVER) / parts;
}

function roundDown(value: number, parts: number): number {
  return Math.floor(value * parts + SLIVER) / parts;
}
