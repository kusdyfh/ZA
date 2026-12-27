import sharp from 'sharp';
import { PICTURE_PIXELS, type PictureSize } from './outfit-photos';

/**
 * Turns the store's product photos into outfits that can hang on a rail and
 * lie in a box, and dolls that can stand on a shelf. The photo of one on
 * white loses its background. A photo of anything else (a model, a room)
 * can't be cut out like that, so it is used whole, as a small print with a
 * white edge. Runs on the server.
 */

interface Layout {
  /** Longest side the photo is worked on at: enough detail, no more. */
  workHeight: number;
  /** Free space around the item, where its shadow falls. */
  margin: { left: number; right: number; top: number; bottom: number };
  /** The outline of an outfit, moved; under the feet of a doll, who stands on it. */
  shadow:
    | { x: number; y: number; blur: number; opacity: number }
    | { underFeet: number };
  /** White edge of a print. */
  printEdge: number;
}

/** The parts of a finished picture: where the item goes, and its shadow, in the picture's pixels. */
const LAYOUTS: Record<PictureSize, Layout> = {
  rail: {
    workHeight: 720,
    margin: { left: 18, right: 8, top: 2, bottom: 16 },
    shadow: { x: -7, y: 8, blur: 6, opacity: 0.26 },
    printEdge: 8,
  },
  box: {
    workHeight: 1500,
    margin: { left: 34, right: 12, top: 4, bottom: 24 },
    shadow: { x: -10, y: 13, blur: 11, opacity: 0.42 },
    printEdge: 18,
  },
  // One is the other at half its size, so a small one can wait in the large one's place.
  shelf: {
    workHeight: 900,
    margin: { left: 4, right: 4, top: 4, bottom: 14 },
    shadow: { underFeet: 0.5 },
    printEdge: 8,
  },
  doll: {
    workHeight: 1500,
    margin: { left: 8, right: 8, top: 8, bottom: 28 },
    shadow: { underFeet: 0.5 },
    printEdge: 16,
  },
};

/** Light comes from the top right, as on the box itself. */
const SHADOW_COLOR = { r: 70, g: 20, b: 42 };

/** Folded into the box, an outfit shows its shirt and the top of its trousers. */
const FOLDED_SHARE = 0.56;
/** At least this tall for its width, so the cut stays under the folded paper. */
const FOLDED_RATIO = 1.45;

interface Photo {
  /** Red, green, blue, alpha. */
  data: Buffer;
  width: number;
  height: number;
}

/** An outfit or a doll alone: its pixels, and how much of each belongs to it (0–255). */
interface Cutout extends Photo {
  mask: Uint8Array;
}

/**
 * The picture of an outfit or a doll, from the first of its photos that can
 * be cut out, or else from a print of its first photo. `load` gives a photo's
 * bytes, or null when it is gone. Null when no photo is left.
 */
export async function drawPicture(
  photoNames: readonly string[],
  size: PictureSize,
  load: (name: string) => Promise<Buffer | null>,
): Promise<Buffer | null> {
  const { workHeight, shadow } = LAYOUTS[size];
  let first: Buffer | null = null;
  for (const name of photoNames) {
    const bytes = await load(name);
    if (!bytes) continue;
    first ??= bytes;
    const cutout = await cutOut(bytes, workHeight, 'underFeet' in shadow);
    if (cutout) return finish(await trim(cutout, size), size);
  }
  return first ? finish(await print(first, size), size) : null;
}

async function readPhoto(bytes: Buffer, workHeight: number): Promise<Photo> {
  const { data, info } = await sharp(bytes)
    .rotate() // as the camera held it
    .resize({
      width: workHeight,
      height: workHeight,
      fit: 'inside',
      withoutEnlargement: true,
    })
    .toColourspace('srgb')
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  return { data, width: info.width, height: info.height };
}

/**
 * The outfit without its background, or null when the photo has no plain
 * one. The dolls wear white coats: with `isDoll` nothing goes but the
 * background's own even white.
 */
export async function cutOut(
  bytes: Buffer,
  workHeight: number,
  isDoll = false,
): Promise<Cutout | null> {
  const photo = await readPhoto(bytes, workHeight);
  const own = ownTransparency(photo);
  if (own) return { ...photo, mask: own };

  const background = plainBackground(photo);
  if (!background) return null;

  // First only the background's own white goes. What is left tells the
  // fabric's color, and so how far from that white the background may reach:
  // well into the blurry rim of a dark outfit, hardly at all for a pale one.
  const strict = outfitWithout(photo, background, () => false, false);
  const fabric = middleColor(photo, strict.mask);
  const depth = Math.max(
    background.r - fabric.r,
    background.g - fabric.g,
    background.b - fabric.b,
  );
  const reach = Math.min(30, depth * 0.35);
  // The pale grey of a soft shadow under the hems goes too, unless the outfit
  // is white or pale grey itself.
  const hasShadow = !isGrey(fabric, 150, 20);
  // A nearly white outfit has white patches of its own: its shine. And where
  // its outline is lost, the background's white runs into it.
  const isPale = depth < 60;
  let outfit = outfitWithout(
    photo,
    background,
    (color) =>
      isNear(color, background, reach) || (hasShadow && isGrey(color, 176, 13)),
    !isPale,
  );
  // A white part, such as a white top over dark trousers, is lost that way.
  if (isDoll || strict.area > outfit.area * 1.2) outfit = strict;
  if (!looksWhole(outfit, photo, isPale ? 0.85 : 0.5)) return null;

  const mask = await soften(outfit.mask, photo);
  if (isDoll) await clearCurls(photo, outfit.mask, mask, background);
  clearEdge(photo, outfit.mask, mask, background);
  return { ...photo, mask };
}

/** The mask of a picture saved without a background already. */
function ownTransparency({ data, width, height }: Photo): Uint8Array | null {
  let clear = 0;
  let count = 0;
  forEachBorderPixel(width, height, (i) => {
    count++;
    if (data[i * 4 + 3]! < 16) clear++;
  });
  if (clear < count * 0.6) return null;
  const mask = new Uint8Array(width * height);
  for (let i = 0; i < mask.length; i++) mask[i] = data[i * 4 + 3]!;
  return mask;
}

interface Color {
  r: number;
  g: number;
  b: number;
}

/** How far apart the pixels of one even white can be. */
const EVEN = 6;

function isNear(color: Color, white: Color, reach = EVEN): boolean {
  return (
    Math.abs(color.r - white.r) <= reach &&
    Math.abs(color.g - white.g) <= reach &&
    Math.abs(color.b - white.b) <= reach
  );
}

/** White or grey, no darker than `darkest`, with no more of a tint than `tint`. */
function isGrey({ r, g, b }: Color, darkest: number, tint: number): boolean {
  const least = Math.min(r, g, b);
  return least >= darkest && Math.max(r, g, b) - least < tint;
}

function colorAt(data: Buffer, i: number): Color {
  return { r: data[i * 4]!, g: data[i * 4 + 1]!, b: data[i * 4 + 2]! };
}

/** The middle one of the outfit's colors, channel by channel. */
function middleColor({ data }: Photo, mask: Uint8Array): Color {
  const counts = [0, 1, 2].map(() => new Uint32Array(256));
  let total = 0;
  for (let i = 0; i < mask.length; i++) {
    if (!mask[i]) continue;
    total++;
    counts.forEach((count, channel) => count[data[i * 4 + channel]!]!++);
  }
  const [r, g, b] = counts.map((count) => {
    let seen = 0;
    return count.findIndex((many) => (seen += many) >= total / 2);
  });
  return { r: r!, g: g!, b: b! };
}

/** The white around the outfit, or null when the photo's edges aren't mostly one even white. */
function plainBackground({ data, width, height }: Photo): Color | null {
  const whites: Color[] = [];
  let count = 0;
  forEachBorderPixel(width, height, (i) => {
    count++;
    const color = colorAt(data, i);
    if (isGrey(color, 225, 13)) whites.push(color);
  });
  // Trousers may run off the bottom of the photo, so not every edge has to be white.
  if (whites.length < count * 0.7) return null;

  const middle = (channel: keyof Color) =>
    whites.map((white) => white[channel]).sort((a, z) => a - z)[
      whites.length >> 1
    ]!;
  const background = { r: middle('r'), g: middle('g'), b: middle('b') };
  // The studio wall behind a model is white too, but it fades from side to side.
  const even = whites.filter((white) => isNear(white, background));
  return even.length >= whites.length * 0.9 ? background : null;
}

function forEachBorderPixel(
  width: number,
  height: number,
  visit: (index: number) => void,
) {
  for (let x = 0; x < width; x++) {
    visit(x);
    visit((height - 1) * width + x);
  }
  for (let y = 1; y < height - 1; y++) {
    visit(y * width);
    visit(y * width + width - 1);
  }
}

interface Outfit {
  /** 255 on the outfit, 0 elsewhere. */
  mask: Uint8Array;
  area: number;
}

const UNSEEN = 0;
const OUTSIDE = 1;
const KEPT = 2;

/**
 * What stays of the photo once its background is taken away: its even white,
 * and what `alsoBackground` adds. The background touches the photo's edge,
 * and so do the gaps it reaches. With `hasClosedGaps`, a large patch of the
 * even white closed in by the outfit (between the legs, when the hems meet)
 * goes too; a small one is a label or a button, and stays. Loose specks go.
 */
function outfitWithout(
  { data, width, height }: Photo,
  background: Color,
  alsoBackground: (color: Color) => boolean,
  hasClosedGaps: boolean,
): Outfit {
  const total = width * height;
  /** 2 where the background's even white is, 1 where the rest of it may be. */
  const light = new Uint8Array(total);
  for (let i = 0; i < total; i++) {
    const color = colorAt(data, i);
    if (isNear(color, background)) light[i] = 2;
    else if (alsoBackground(color)) light[i] = 1;
  }

  const found = new Uint8Array(total);
  const queue = new Int32Array(total);
  /**
   * Marks the patch around `start` that is light, or isn't, like it. Its
   * pixels are then queue[0…size]; `even` counts those of the even white, and
   * `isLoose` tells whether the patch touches the outside.
   */
  const spread = (start: number, mark: number) => {
    const isLight = light[start]! > 0;
    let size = 0;
    let even = 0;
    let isLoose = false;
    const visit = (i: number) => {
      if (found[i] === UNSEEN && light[i]! > 0 === isLight) {
        found[i] = mark;
        queue[size++] = i;
        if (light[i] === 2) even++;
      } else if (found[i] === OUTSIDE) isLoose = true;
    };
    visit(start);
    for (let at = 0; at < size; at++) {
      const i = queue[at]!;
      const x = i % width;
      if (x > 0) visit(i - 1);
      if (x < width - 1) visit(i + 1);
      if (i >= width) visit(i - width);
      if (i < total - width) visit(i + width);
    }
    return { size, even, isLoose };
  };

  forEachBorderPixel(width, height, (i) => {
    if (light[i] && found[i] === UNSEEN) spread(i, OUTSIDE);
  });
  for (let i = 0; i < total; i++) {
    if (found[i] !== UNSEEN) continue;
    const { size, even, isLoose } = spread(i, KEPT);
    const isGap = hasClosedGaps && size > total * 0.0025 && even > size * 0.5;
    // Loose only: the letters printed on a label are small and dark too.
    const isSpeck = light[i] === 0 && isLoose && size < total * 0.0015;
    if (isGap || isSpeck) {
      for (let at = 0; at < size; at++) found[queue[at]!] = OUTSIDE;
    }
  }

  const mask = new Uint8Array(total);
  let area = 0;
  for (let i = 0; i < total; i++) {
    if (found[i] === KEPT) {
      mask[i] = 255;
      area++;
    }
  }
  return { mask, area };
}

/**
 * Whether the cut left an outfit rather than scraps: a fair share of the
 * photo, and at least `solid` of it from its left edge to its right one (the
 * store's outfits come to 0.95). White fabric can come out in tatters.
 */
function looksWhole(
  { mask, area }: Outfit,
  { width, height }: Photo,
  solid: number,
): boolean {
  if (area < width * height * 0.04 || area > width * height * 0.85) {
    return false;
  }
  let spans = 0;
  for (let y = 0; y < height; y++) {
    let left = y * width;
    let right = left + width - 1;
    while (left <= right && !mask[left]) left++;
    while (right >= left && !mask[right]) right--;
    spans += right - left + 1;
  }
  return area > spans * solid;
}

/** Draws the mask in by a pixel, past the background's white rim, and softens its edge. */
async function soften(
  mask: Uint8Array,
  { width, height }: Photo,
): Promise<Uint8Array> {
  return sharp(mask, { raw: { width, height, channels: 1 } })
    .blur(1.6)
    .linear(2.2, -170)
    .toColourspace('b-w')
    .raw()
    .toBuffer();
}

/** How far the background's white reaches into the outfit's edge, in pixels. */
const EDGE = 2;
/** Fabric closer to the background's white than this can't be told from it. */
const LEAST_CONTRAST = 40;

/**
 * The pixels along the outfit's edge are part background: left alone, they
 * draw a white line around it once it lies on something darker. Each takes
 * the color of the fabric beside it, and only as much of it as the photo
 * shows there. Goes inwards from outside, and stops at the first full pixel,
 * so white stitches behind the edge stay.
 */
function clearEdge(
  { data, width }: Photo,
  outfit: Uint8Array,
  mask: Uint8Array,
  background: Color,
) {
  const photo = Buffer.from(data);
  /** What the background's white has more of than a pixel. */
  const inkAt = (i: number): Color => {
    const { r, g, b } = colorAt(photo, i);
    return { r: background.r - r, g: background.g - g, b: background.b - b };
  };
  const product = (a: Color, z: Color) => a.r * z.r + a.g * z.g + a.b * z.b;

  const around: number[] = [];
  for (let y = -EDGE; y <= EDGE; y++) {
    for (let x = -EDGE; x <= EDGE; x++) {
      if (x * x + y * y <= EDGE * EDGE) around.push(y * width + x);
    }
  }

  let front: number[] = [];
  for (let i = 0; i < mask.length; i++) {
    if (mask[i] && !outfit[i]) front.push(i);
  }
  const seen = new Uint8Array(mask.length);
  for (let depth = 0; depth <= EDGE; depth++) {
    const next: number[] = [];
    for (const i of front) {
      let fabric = i;
      let contrast = LEAST_CONTRAST ** 2;
      for (const step of around) {
        if (!outfit[i + step]) continue;
        const ink = inkAt(i + step);
        if (product(ink, ink) > contrast) {
          fabric = i + step;
          contrast = product(ink, ink);
        }
      }
      if (fabric === i) continue;
      const share = product(inkAt(i), inkAt(fabric)) / contrast;
      if (share > 0.8) continue;
      photo.copy(data, i * 4, fabric * 4, fabric * 4 + 3);
      mask[i] = Math.min(mask[i]!, Math.max(0, Math.round(share * 255)));
      for (const to of [i - 1, i + 1, i - width, i + width]) {
        if (!outfit[to] || seen[to]) continue;
        seen[to] = 1;
        next.push(to);
      }
    }
    front = next;
  }
}

/** A doll's curls reach this far down her. */
const CURLS_SHARE = 0.6;
/** Half of the widest gap between them, as a share of the photo's height. */
const REACH = 0.016;
/** Hair is at least this much darker than the background's white. */
const LEAST_HAIR = 150;

/**
 * Between a doll's curls the white behind her shows through, far deeper than
 * along a hem, and it would sparkle on a dark scrub. A pixel there that is a
 * mix of that white and of the hair beside it keeps the hair's share alone.
 * Her coat is as pale, but wider than any gap between curls: it stays.
 */
async function clearCurls(
  { data, width, height }: Photo,
  doll: Uint8Array,
  mask: Uint8Array,
  background: Color,
) {
  const head = doll.indexOf(255);
  const feet = doll.lastIndexOf(255);
  const lowest = head + (feet - head) * CURLS_SHARE;
  /** The widest gap, half of it. */
  const reach = Math.round(height * REACH);

  const photo = Buffer.from(data);
  /** What the background's white has more of than a pixel. */
  const inkAt = (i: number): Color => {
    const { r, g, b } = colorAt(photo, i);
    return { r: background.r - r, g: background.g - g, b: background.b - b };
  };
  const product = (a: Color, z: Color) => a.r * z.r + a.g * z.g + a.b * z.b;

  const pale = new Uint8Array(mask.length);
  for (let i = 0; i < pale.length; i++) {
    const { r, g, b } = inkAt(i);
    if (doll[i] && Math.max(r, g, b) < 100) pale[i] = 255;
  }
  // What is still there once it is drawn in by `reach` is wide. (Sharp's
  // names are for black shapes on white: its "dilate" is what thins these.)
  const raw = { width, height, channels: 1 } as const;
  const thinned = await sharp(pale, { raw })
    .dilate(reach)
    .toColourspace('b-w')
    .raw()
    .toBuffer();
  const coat = await sharp(thinned, { raw })
    .erode(reach + 2)
    .toColourspace('b-w')
    .raw()
    .toBuffer();

  const step = Math.max(1, Math.round(reach / 4));
  const around: number[] = [];
  for (let y = -reach; y <= reach; y += step) {
    for (let x = -reach; x <= reach; x += step) {
      if (x * x + y * y <= reach * reach) around.push(y * width + x);
    }
  }

  // Goes inwards from outside, a pixel at a time. A strand of hair in the way
  // takes as long as several.
  const STRAND = 5;
  const fronts: number[][] = Array.from({ length: reach * 2 }, () => []);
  const seen = new Uint8Array(mask.length);
  const goOn = (from: number, depth: number) => {
    for (const to of [from - 1, from + 1, from - width, from + width]) {
      if (!doll[to] || seen[to] || to > lowest) continue;
      seen[to] = 1;
      fronts[depth]?.push(to);
    }
  };
  for (let i = 0; i < lowest; i++) if (!doll[i]) goOn(i, 0);
  fronts.forEach((front, depth) => {
    for (const i of front) {
      if (coat[i]) continue;
      const own = inkAt(i);
      const amount = product(own, own);
      let hair = own;
      let most = amount;
      for (const to of around) {
        if (!doll[i + to]) continue;
        const ink = inkAt(i + to);
        const much = product(ink, ink);
        if (much > most) [hair, most] = [ink, much];
      }
      const share = product(own, hair) / most;
      // Next to white, a pixel's tint is only the camera's noise.
      const isMix =
        share < 0.8 &&
        most > LEAST_HAIR ** 2 &&
        (amount < LEAST_CONTRAST ** 2 || share * share * most > amount * 0.9);
      goOn(i, depth + (isMix ? 1 : STRAND));
      if (!isMix) continue;
      // Its own color without the white. Too little is left of some to tell.
      const part = share / 0.8;
      const ink =
        part > 0.2
          ? { r: own.r / part, g: own.g / part, b: own.b / part }
          : hair;
      data[i * 4] = Math.max(0, Math.round(background.r - ink.r));
      data[i * 4 + 1] = Math.max(0, Math.round(background.g - ink.g));
      data[i * 4 + 2] = Math.max(0, Math.round(background.b - ink.b));
      mask[i] = Math.min(mask[i]!, Math.round(part * 255));
    }
  });
}

/** The outfit by itself, cropped close; in the box, only the part that shows. */
async function trim(
  { data, mask, width, height }: Cutout,
  size: PictureSize,
): Promise<Buffer> {
  let [left, right, top, bottom] = [width, 0, height, 0];
  const pixels = Buffer.from(data);
  for (let y = 0, i = 0; y < height; y++) {
    for (let x = 0; x < width; x++, i++) {
      pixels[i * 4 + 3] = mask[i]!;
      if (mask[i]! < 24) continue;
      if (x < left) left = x;
      if (x > right) right = x;
      if (y < top) top = y;
      bottom = y;
    }
  }
  const wide = right - left + 1;
  let tall = bottom - top + 1;
  if (size === 'box') {
    tall = Math.min(
      tall,
      Math.round(Math.max(tall * FOLDED_SHARE, wide * FOLDED_RATIO)),
    );
  }
  return sharp(pixels, { raw: { width, height, channels: 4 } })
    .extract({ left, top, width: wide, height: tall })
    .png({ compressionLevel: 0 })
    .toBuffer();
}

/** The photo as a print on white paper. */
async function print(bytes: Buffer, size: PictureSize): Promise<Buffer> {
  const edge = LAYOUTS[size].printEdge;
  const room = roomIn(size);
  return sharp(bytes)
    .rotate()
    .resize({
      width: room.width - edge * 2,
      height: room.height - edge * 2,
      fit: 'inside',
    })
    .flatten({ background: '#ffffff' })
    .extend({
      top: edge,
      bottom: edge,
      left: edge,
      right: edge,
      background: '#fffdf9',
    })
    .png({ compressionLevel: 0 })
    .toBuffer();
}

function roomIn(size: PictureSize) {
  const { width, height } = PICTURE_PIXELS[size];
  const { margin } = LAYOUTS[size];
  return {
    width: width - margin.left - margin.right,
    height: height - margin.top - margin.bottom,
  };
}

/** Lays the item in its picture over its own shadow: hung from the top, or standing at the foot. */
async function finish(item: Buffer, size: PictureSize): Promise<Buffer> {
  const { width, height } = PICTURE_PIXELS[size];
  const { margin, shadow } = LAYOUTS[size];
  const room = roomIn(size);
  const { data, info } = await sharp(item)
    .resize({ ...room, fit: 'inside' })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const left = margin.left + Math.round((room.width - info.width) / 2);
  const stands = 'underFeet' in shadow;
  const top = stands ? height - margin.bottom - info.height : margin.top;

  // The shadow is in one color.
  const shade = Buffer.alloc(width * height * 4);
  for (let i = 0; i < width * height; i++) {
    shade[i * 4] = SHADOW_COLOR.r;
    shade[i * 4 + 1] = SHADOW_COLOR.g;
    shade[i * 4 + 2] = SHADOW_COLOR.b;
  }
  if (stands) {
    // On the ground, a little wider than the feet and darkest between them.
    const feet = feetOf(data, info);
    const centerX = left + (feet.left + feet.right) / 2;
    const centerY = top + info.height - margin.bottom * 0.1;
    const reachX = (feet.right - feet.left) * 0.62;
    const reachY = margin.bottom * 0.95;
    for (let y = Math.ceil(centerY - reachY); y < height; y++) {
      for (let x = 0; x < width; x++) {
        const away = Math.hypot((x - centerX) / reachX, (y - centerY) / reachY);
        if (away >= 1) continue;
        shade[(y * width + x) * 4 + 3] = Math.round(
          255 * shadow.underFeet * (1 - away),
        );
      }
    }
  } else {
    // The item's own outline, moved.
    for (let y = 0; y < info.height; y++) {
      const toY = y + top + shadow.y;
      if (toY >= height) break;
      for (let x = 0; x < info.width; x++) {
        const toX = x + left + shadow.x;
        if (toX < 0 || toX >= width) continue;
        shade[(toY * width + toX) * 4 + 3] = Math.round(
          data[(y * info.width + x) * 4 + 3]! * shadow.opacity,
        );
      }
    }
  }
  const softShade = await sharp(shade, { raw: { width, height, channels: 4 } })
    .blur(stands ? margin.bottom / 9 : shadow.blur)
    .png({ compressionLevel: 0 })
    .toBuffer();

  return sharp({
    create: {
      width,
      height,
      channels: 4,
      background: { ...SHADOW_COLOR, alpha: 0 },
    },
  })
    .composite([
      { input: softShade, left: 0, top: 0 },
      {
        input: data,
        raw: { width: info.width, height: info.height, channels: 4 },
        left,
        top,
      },
    ])
    .webp({ quality: 82, alphaQuality: 90, smartSubsample: true })
    .toBuffer();
}

/** Where the item touches the ground: from its first column to its last, just above its foot. */
function feetOf(
  data: Buffer,
  { width, height }: { width: number; height: number },
): { left: number; right: number } {
  let [left, right] = [width, 0];
  for (let y = Math.floor(height * 0.96); y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (data[(y * width + x) * 4 + 3]! < 128) continue;
      if (x < left) left = x;
      if (x > right) right = x;
    }
  }
  return { left, right };
}
