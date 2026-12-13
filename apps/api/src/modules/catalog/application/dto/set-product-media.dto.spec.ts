import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { SetProductMediaDto } from './set-product-media.dto';

/** Validation errors for a media set holding one cover image with these extra fields. */
async function errorsFor(extra: Record<string, unknown>) {
  const dto = plainToInstance(SetProductMediaDto, {
    media: [
      {
        type: 'IMAGE',
        url: 'https://example.com/a.jpg',
        altText: 'A',
        isCover: true,
        ...extra,
      },
    ],
  });
  return validate(dto);
}

describe('SetProductMediaDto — framing', () => {
  it('accepts a photo without a framing (it shows whole)', async () => {
    expect(await errorsFor({})).toHaveLength(0);
  });

  it('accepts a framing within the limits', async () => {
    expect(
      await errorsFor({ framing: { zoom: 0.5, offsetX: -100, offsetY: 100 } }),
    ).toHaveLength(0);
    expect(
      await errorsFor({ framing: { zoom: 3, offsetX: 12.5, offsetY: -7.25 } }),
    ).toHaveLength(0);
  });

  it.each([
    { zoom: 0.4, offsetX: 0, offsetY: 0 },
    { zoom: 3.5, offsetX: 0, offsetY: 0 },
    { zoom: 1, offsetX: 101, offsetY: 0 },
    { zoom: 1, offsetX: 0, offsetY: -101 },
    { zoom: '1', offsetX: 0, offsetY: 0 },
    { zoom: 1, offsetX: 0 },
  ])('rejects the framing %j', async (framing) => {
    expect(await errorsFor({ framing })).not.toHaveLength(0);
  });
});
