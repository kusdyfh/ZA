/** @jest-environment node */
import { drawPicture } from '@/features/box/cut-out';
import { API_BASE_URL } from '@/lib/config';
import { GET } from './route';

jest.mock('@/features/box/cut-out', () => ({ drawPicture: jest.fn() }));
const draw = jest.mocked(drawPicture);

let lastPhoto = 0;
/** A photo no other test has asked for, since the route keeps its pictures. */
const newPhoto = () =>
  `${(++lastPhoto).toString(16).padStart(8, '0')}-0000-4000-8000-000000000000.png`;

const get = (size: string, photos: string) =>
  GET(new Request('http://localhost/'), {
    params: Promise.resolve({ size, photos }),
  });

describe('GET /cutouts/v1/<size>/<photos>', () => {
  let logged: jest.SpyInstance;
  beforeEach(() => {
    draw.mockReset().mockResolvedValue(Buffer.from('picture'));
    logged = jest.spyOn(console, 'error').mockImplementation(() => undefined);
  });
  afterEach(() => jest.restoreAllMocks());

  it('draws a picture once, and lets browsers keep it', async () => {
    const [photo, other] = [newPhoto(), newPhoto()];
    const [first, second] = await Promise.all([
      get('box', `${photo}~${other}`),
      get('box', `${photo}~${other}`),
    ]);

    expect(first?.status).toBe(200);
    expect(first?.headers.get('Content-Type')).toBe('image/webp');
    expect(first?.headers.get('Cache-Control')).toContain('immutable');
    expect(await first?.text()).toBe('picture');
    expect(await second?.text()).toBe('picture');
    expect(draw).toHaveBeenCalledTimes(1);
    expect(draw).toHaveBeenCalledWith(
      [photo, other],
      'box',
      expect.any(Function),
    );

    await get('rail', photo);
    await get('shelf', photo);
    expect(draw).toHaveBeenCalledTimes(3);
    expect(draw).toHaveBeenLastCalledWith(
      [photo],
      'shelf',
      expect.any(Function),
    );
  });

  it('answers only for its own pictures', async () => {
    expect((await get('huge', newPhoto())).status).toBe(404);
    expect((await get('box', 'shirt.png')).status).toBe(404);
    expect((await get('box', `${newPhoto()}~../secret`)).status).toBe(404);
    expect(draw).not.toHaveBeenCalled();
  });

  it('reads the photos from the store’s uploads', async () => {
    const photo = newPhoto();
    await get('rail', photo);
    const load = draw.mock.calls[0]![2];
    const fetched = jest
      .spyOn(global, 'fetch')
      .mockResolvedValueOnce(new Response('bytes'))
      .mockResolvedValueOnce(new Response(null, { status: 404 }))
      .mockResolvedValueOnce(new Response(null, { status: 500 }));

    expect((await load(photo))?.toString()).toBe('bytes');
    expect((fetched.mock.calls[0]![0] as URL).href).toBe(
      `${new URL(API_BASE_URL).origin}/uploads/products/${photo}`,
    );
    expect(await load(photo)).toBeNull();
    await expect(load(photo)).rejects.toThrow('500');
  });

  it('tries again after a failure, and keeps none', async () => {
    const photo = newPhoto();
    draw.mockRejectedValueOnce(new Error('The API is away.'));
    const failed = await get('rail', photo);
    expect(failed.status).toBe(502);
    expect(failed.headers.get('Cache-Control')).toBe('no-store');
    expect(logged).toHaveBeenCalledTimes(1);

    draw.mockResolvedValueOnce(null);
    const gone = await get('rail', photo);
    expect(gone.status).toBe(404);
    expect(gone.headers.get('Cache-Control')).toBe('no-store');

    expect((await get('rail', photo)).status).toBe(200);
  });

  it('draws two at a time', async () => {
    const finish: Array<() => void> = [];
    draw.mockImplementation(
      () =>
        new Promise((resolve) =>
          finish.push(() => resolve(Buffer.from('picture'))),
        ),
    );
    const asked = [newPhoto(), newPhoto(), newPhoto()].map((photo) =>
      get('rail', photo),
    );
    await new Promise(setImmediate);
    expect(draw).toHaveBeenCalledTimes(2);

    finish[0]!();
    await asked[0];
    await new Promise(setImmediate);
    expect(draw).toHaveBeenCalledTimes(3);
    finish.slice(1).forEach((done) => done());
    expect((await Promise.all(asked)).map((answer) => answer.status)).toEqual([
      200, 200, 200,
    ]);
  });
});
