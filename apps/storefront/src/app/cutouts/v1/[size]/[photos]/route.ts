import { drawPicture } from '@/features/box/cut-out';
import {
  isPictureSize,
  readPhotoNames,
  type PictureSize,
} from '@/features/box/outfit-photos';
import { API_BASE_URL } from '@/lib/config';

/**
 * An outfit's picture for the box section, or a doll's for her cabinet, cut
 * out of the store's product photos (features/box/cut-out.ts):
 * /cutouts/v1/box/<photo>~<photo>.
 *
 * Drawing one takes a good part of a second, so each is drawn once and kept
 * in memory, and browsers keep it for a year. New photos have new names, so
 * a kept picture is never out of date.
 */
export const runtime = 'nodejs';

const FOREVER = { 'Cache-Control': 'public, max-age=31536000, immutable' };
const NOT_KEPT = { 'Cache-Control': 'no-store' };

/** About 10 MB at most: a small picture is some 15 KB, a large one 60 KB. */
const MAX_KEPT = 240;
const kept = new Map<string, Promise<Buffer | null>>();

/** Drawn a few at a time, so a first visit can't tie up the whole server. */
const MAX_AT_ONCE = 2;
const MAX_WAITING = 120;
let drawing = 0;
const waiting: Array<() => void> = [];

async function inTurn<T>(work: () => Promise<T>): Promise<T> {
  if (drawing >= MAX_AT_ONCE) {
    if (waiting.length >= MAX_WAITING) throw new Error('Too many pictures.');
    await new Promise<void>((resolve) => waiting.push(resolve));
  } else drawing++;
  try {
    return await work();
  } finally {
    const next = waiting.shift();
    // The next one takes this one's place.
    if (next) next();
    else drawing--;
  }
}

async function loadPhoto(name: string): Promise<Buffer | null> {
  const address = new URL(`/uploads/products/${name}`, API_BASE_URL);
  const response = await fetch(address, {
    cache: 'no-store',
    signal: AbortSignal.timeout(15_000),
  });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`Photo ${name}: ${response.status}`);
  return Buffer.from(await response.arrayBuffer());
}

function pictureOf(size: PictureSize, names: string[]): Promise<Buffer | null> {
  const key = `${size}/${names.join()}`;
  const known = kept.get(key);
  if (known) return known;

  const picture = inTurn(() => drawPicture(names, size, loadPhoto));
  kept.set(key, picture);
  // A failure is tried again on the next request.
  picture.then(
    (bytes) => bytes ?? kept.delete(key),
    () => kept.delete(key),
  );
  if (kept.size > MAX_KEPT) kept.delete(kept.keys().next().value!);
  return picture;
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ size: string; photos: string }> },
): Promise<Response> {
  const { size, photos } = await params;
  const names = readPhotoNames(photos);
  if (!isPictureSize(size) || !names)
    return new Response(null, { status: 404 });

  try {
    const picture = await pictureOf(size, names);
    return picture
      ? new Response(new Uint8Array(picture), {
          headers: { 'Content-Type': 'image/webp', ...FOREVER },
        })
      : new Response(null, { status: 404, headers: NOT_KEPT });
  } catch (error) {
    console.error('Picture not drawn', error);
    return new Response(null, { status: 502, headers: NOT_KEPT });
  }
}
