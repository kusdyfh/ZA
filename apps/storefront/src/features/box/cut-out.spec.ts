/** @jest-environment node */
import sharp from 'sharp';
import { cutOut, drawPicture } from './cut-out';
import { PICTURE_PIXELS } from './outfit-photos';

const WIDTH = 400;
const HEIGHT = 600;

/** A drawing of a photo, 400 by 600. */
const photo = (shapes: string) =>
  sharp(
    Buffer.from(
      `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}">${shapes}</svg>`,
    ),
  )
    .png()
    .toBuffer();

const on = (color: string) =>
  `<rect width="100%" height="100%" fill="${color}"/>`;

/** A top and trousers. The hems meet, so the gap between the legs is closed in. */
const outfit = (color: string) =>
  `<path fill="${color}" fill-rule="evenodd" d="M130 60h140l70 110-45 30-35-50v130l30 270H110l30-270V150l-35 50-45-30Z M200 340l30 170h-60Z"/>`;
const LABEL = '<rect x="188" y="70" width="24" height="12" fill="#ffffff"/>';

/** How much of the outfit is at a point: 0 is background, 255 all of it. */
async function maskOf(bytes: Buffer, isDoll = false) {
  const cut = await cutOut(bytes, HEIGHT, isDoll);
  return cut && ((x: number, y: number) => cut.mask[y * cut.width + x]);
}

/**
 * A doll on white: brown hair with thin gaps between its curls, a face, a
 * white coat drawn by its outline over a colored shirt, and shoes.
 */
const DOLL =
  '<path fill="#5a3a22" d="M100 40h200v220H100Z"/>' +
  '<path stroke="#ffffff" stroke-width="5" d="M118 40v200M134 40v200M270 40v200M286 40v200"/>' +
  '<ellipse cx="200" cy="150" rx="55" ry="60" fill="#f0c6a8"/>' +
  '<path fill="#ffffff" stroke="#c9c9c9" stroke-width="3" d="M120 262h160v180H120Z"/>' +
  '<path fill="#005a66" d="M185 262h30v180h-30Z M140 444h50v90h-50Z M210 444h50v90h-50Z"/>' +
  '<path fill="#f08aa4" d="M135 534h55v26h-55Z M210 534h55v26h-55Z"/>';

describe('cutOut', () => {
  it('takes the white around an outfit away, and between its legs', async () => {
    const at = await maskOf(await photo(on('#fefefe') + outfit('#b01860')));
    expect(at?.(200, 250)).toBe(255);
    expect(at?.(120, 540)).toBe(255);
    expect(at?.(10, 10)).toBe(0);
    expect(at?.(390, 590)).toBe(0);
    expect(at?.(200, 460)).toBe(0);
  });

  it('leaves the white label in the collar', async () => {
    const at = await maskOf(
      await photo(on('#fefefe') + outfit('#b01860') + LABEL),
    );
    expect(at?.(200, 76)).toBe(255);
  });

  it('leaves none of the white along the edge, and keeps stitches behind it', async () => {
    const stitch = '<path stroke="#ffffff" stroke-width="2" d="M146 180v80"/>';
    const bytes = await photo(on('#fefefe') + outfit('#1b2a4a') + stitch);
    const { data, mask, width } = (await cutOut(bytes, HEIGHT))!;
    const redAt = (i: number) => data[i * 4]!;

    const onStitch = 220 * width + 146;
    expect(redAt(onStitch)).toBeGreaterThan(240);
    expect(mask[onStitch]).toBe(255);

    let lightest = 0;
    for (let y = 360; y < 540; y++) {
      for (let x = 0; x < width; x++) {
        const i = y * width + x;
        if (mask[i]! > 40) lightest = Math.max(lightest, redAt(i));
      }
    }
    expect(lightest).toBeLessThan(80);
  });

  it('drops the soft shadow on the floor', async () => {
    const at = await maskOf(
      await photo(
        on('#fefefe') +
          '<ellipse cx="200" cy="560" rx="160" ry="22" fill="#d9d7d8"/>' +
          outfit('#1b2a4a'),
      ),
    );
    expect(at?.(60, 560)).toBe(0);
    expect(at?.(120, 540)).toBe(255);
  });

  it.each([
    ['off-white', outfit('#ffecd4'), '#ffffff'],
    ['nearly white', outfit('#f1eeea'), '#ffffff'],
    ['white, drawn by its outline', outfit('#fff" stroke="#dedede'), '#fff'],
    ['silver', outfit('#c4c1c4'), '#e4e1e4'],
  ])(
    'keeps a pale outfit whole, shine and all: %s',
    async (_, drawing, shine) => {
      const at = await maskOf(
        await photo(
          on('#ffffff') +
            drawing +
            `<ellipse cx="200" cy="170" rx="45" ry="50" fill="${shine}"/>`,
        ),
      );
      expect(at?.(200, 170)).toBe(255);
      expect(at?.(200, 250)).toBe(255);
      expect(at?.(120, 540)).toBe(255);
      expect(at?.(10, 10)).toBe(0);
    },
  );

  it('keeps a white top over dark trousers', async () => {
    const at = await maskOf(
      await photo(
        on('#fefefe') +
          '<path fill="#1b2a4a" d="M140 270h120l30 280h-70l-20-210-20 210h-70Z"/>' +
          '<path fill="#ffffff" stroke="#cfcfcf" d="M130 60h140l70 110-45 30-35-50v130H140V150l-35 50-45-30Z"/>',
      ),
    );
    expect(at?.(200, 200)).toBe(255);
    expect(at?.(140, 500)).toBe(255);
    expect(at?.(200, 530)).toBe(0);
  });

  it('refuses white on white where the outline has faded', async () => {
    const folds =
      '<path fill="none" stroke="#dedede" stroke-width="20" d="M130 60h140l70 110-45 30M110 550l30-270M290 550l-30-270"/>';
    expect(
      await maskOf(await photo(on('#ffffff') + outfit('#fefefe') + folds)),
    ).toBeNull();
  });

  it('takes a picture without a background as it is', async () => {
    const at = await maskOf(await photo(outfit('#ffffff')));
    expect(at?.(200, 250)).toBe(255);
    expect(at?.(10, 10)).toBe(0);
  });

  it.each([
    ['a room', on('#8c7466')],
    [
      'a studio wall that fades from side to side',
      '<linearGradient id="wall"><stop stop-color="#fafafa"/><stop offset="1" stop-color="#e3e2e4"/></linearGradient>' +
        on('url(#wall)'),
    ],
  ])('refuses %s', async (_, background) => {
    expect(
      await maskOf(await photo(background + outfit('#b01860'))),
    ).toBeNull();
  });

  it('refuses a photo with nothing on it', async () => {
    expect(await maskOf(await photo(on('#ffffff')))).toBeNull();
  });

  it('keeps all of a doll in a white coat, and none of the white between her curls', async () => {
    const at = await maskOf(await photo(on('#ffffff') + DOLL), true);
    // Her coat on both sides, her face, hair, shirt and shoes.
    for (const [x, y] of [
      [150, 350],
      [250, 350],
      [200, 150],
      [110, 100],
      [200, 350],
      [160, 545],
    ] as const) {
      expect(at?.(x, y)).toBe(255);
    }
    // Two gaps on each side, from the outer one to the inner one.
    for (const x of [118, 134, 270, 286]) expect(at?.(x, 140)).toBeLessThan(30);
    expect(at?.(50, 300)).toBe(0);
    expect(at?.(200, 500)).toBe(0);
  });
});

describe('drawPicture', () => {
  /** How clear the finished picture's corner is, and its size. */
  async function look(picture: Buffer | null) {
    const { data, info } = await sharp(picture!)
      .ensureAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });
    const middle = (info.width * 40 + info.width / 2) * 4;
    return {
      size: { width: info.width, height: info.height },
      corner: data[3],
      middle: [...data.subarray(middle, middle + 4)],
    };
  }

  it.each(['rail', 'box'] as const)(
    'gives the %s its picture, without a background',
    async (size) => {
      const bytes = await photo(on('#fefefe') + outfit('#b01860'));
      const picture = await look(
        await drawPicture(['a'], size, () => Promise.resolve(bytes)),
      );
      expect(picture.size).toEqual(PICTURE_PIXELS[size]);
      expect(picture.corner).toBe(0);
      const [red, green, blue, alpha] = picture.middle;
      expect(alpha).toBe(255);
      expect(red).toBeGreaterThan(150);
      expect(green).toBeLessThan(60);
      expect(blue).toBeLessThan(130);
    },
  );

  it('stands a doll on the ground, the small one just like the large one', async () => {
    const bytes = await photo(on('#ffffff') + DOLL);
    const { width, height } = PICTURE_PIXELS.shelf;
    /** How solid each point is, at the small one's size. */
    const solidity = async (size: 'shelf' | 'doll') => {
      const picture = (await drawPicture(['a'], size, () =>
        Promise.resolve(bytes),
      ))!;
      expect(await sharp(picture).metadata()).toMatchObject(
        PICTURE_PIXELS[size],
      );
      return sharp(picture)
        .resize({ width, height })
        .extractChannel('alpha')
        .raw()
        .toBuffer();
    };
    const [shelf, doll] = [await solidity('shelf'), await solidity('doll')];

    const apart = shelf.reduce((sum, a, i) => sum + Math.abs(a - doll[i]!), 0);
    expect(apart / shelf.length).toBeLessThan(3);
    const mostAt = (y: number) =>
      Math.max(...shelf.subarray(y * width, (y + 1) * width));
    // Her shoes, then only the shadow under them.
    expect(mostAt(height - 18)).toBe(255);
    expect(mostAt(height - 10)).toBeGreaterThan(20);
    expect(mostAt(height - 10)).toBeLessThan(160);
    expect(shelf[0]).toBe(0);
  });

  it('passes over a model for the first photo of the outfit alone', async () => {
    const photos: Record<string, Buffer> = {
      model: await photo(on('#404040') + outfit('#00aa00')),
      alone: await photo(on('#fefefe') + outfit('#b01860')),
    };
    const { corner, middle } = await look(
      await drawPicture(['gone', 'model', 'alone'], 'rail', (name) =>
        Promise.resolve(photos[name] ?? null),
      ),
    );
    expect(corner).toBe(0);
    expect(middle[0]).toBeGreaterThan(150);
  });

  it('shows the first photo as a print when none can be cut out', async () => {
    const photos: Record<string, Buffer> = {
      first: await photo(on('#404040')),
      second: await photo(on('#d02020')),
    };
    const { middle } = await look(
      await drawPicture(['first', 'second'], 'rail', (name) =>
        Promise.resolve(photos[name]!),
      ),
    );
    expect(middle[3]).toBe(255);
    expect(Math.abs(middle[0]! - 0x40)).toBeLessThan(6);
  });

  it('is null when every photo is gone', async () => {
    expect(
      await drawPicture(['a', 'b'], 'box', () => Promise.resolve(null)),
    ).toBeNull();
  });
});
