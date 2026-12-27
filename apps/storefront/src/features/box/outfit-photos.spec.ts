import {
  isPictureSize,
  joinPhotoNames,
  MAX_PHOTOS,
  photoNameOf,
  PICTURE_PIXELS,
  pictureUrl,
  readPhotoNames,
} from './outfit-photos';

const NAME = '3bd44997-0150-45f1-a2e2-288c5dc7653c.png';
const OTHER = '413757b9-1db6-4001-b178-bb66ceab11e3.jpg';

describe('outfit pictures’ addresses', () => {
  it('name the store’s own uploads', () => {
    expect(
      photoNameOf(`https://api.example.com/uploads/products/${NAME}`),
    ).toBe(NAME);
    expect(photoNameOf(`/uploads/products/${NAME}`)).toBe(NAME);
    expect(pictureUrl('rail', joinPhotoNames([NAME, OTHER]))).toBe(
      `/cutouts/v1/rail/${NAME}~${OTHER}`,
    );
  });

  it('read back as the same photos', () => {
    expect(readPhotoNames(joinPhotoNames([NAME, OTHER]))).toEqual([
      NAME,
      OTHER,
    ]);
    const many = Array<string>(MAX_PHOTOS + 3).fill(NAME);
    expect(readPhotoNames(joinPhotoNames(many))).toHaveLength(MAX_PHOTOS);
  });

  it('know their own sizes', () => {
    expect(['rail', 'box', 'shelf', 'doll'].every(isPictureSize)).toBe(true);
    expect(['huge', '', 'toString'].some(isPictureSize)).toBe(false);
    // So the small picture of a doll can wait in the large one's place.
    const { shelf, doll } = PICTURE_PIXELS;
    expect(doll).toEqual({ width: shelf.width * 2, height: shelf.height * 2 });
  });

  it.each([
    'https://images.example.com/shirt.png',
    `https://api.example.com/uploads/products/${NAME}/more`,
    'https://api.example.com/uploads/products/shirt.png',
    'https://api.example.com/uploads/products/film.mp4',
  ])('don’t take %s for an upload', (url) => {
    expect(photoNameOf(url)).toBeNull();
  });

  it.each([
    '',
    'shirt.png',
    '..%2F..%2Fsecret',
    `${NAME}~`,
    `${NAME}~../../etc/passwd`,
    `x${NAME}`,
    Array(MAX_PHOTOS + 1)
      .fill(NAME)
      .join('~'),
  ])('are refused when they ask for anything else (%#)', (segment) => {
    expect(readPhotoNames(segment)).toBeNull();
  });
});
