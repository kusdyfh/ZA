import { detectImageType } from './image-signature';

describe('detectImageType', () => {
  it('recognises JPEG, PNG, GIF and WEBP by their first bytes', () => {
    expect(
      detectImageType(Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00]))?.extension,
    ).toBe('jpg');
    expect(
      detectImageType(
        Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00]),
      )?.extension,
    ).toBe('png');
    expect(
      detectImageType(Buffer.from('GIF89a\x01\x00', 'latin1'))?.extension,
    ).toBe('gif');
    expect(
      detectImageType(Buffer.from('RIFF\x24\x00\x00\x00WEBPVP8 ', 'latin1'))
        ?.extension,
    ).toBe('webp');
  });

  it('rejects files that only claim to be images', () => {
    expect(
      detectImageType(Buffer.from('<html><script>alert(1)</script></html>')),
    ).toBeNull();
    expect(
      detectImageType(
        Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"></svg>'),
      ),
    ).toBeNull();
    expect(detectImageType(Buffer.from('%PDF-1.7'))).toBeNull();
    expect(detectImageType(Buffer.alloc(0))).toBeNull();
  });
});
