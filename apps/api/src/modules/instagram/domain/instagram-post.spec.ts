import { instagramPermalinkOf, isInstagramVideo } from './instagram-post';

describe('instagramPermalinkOf', () => {
  it.each([
    [
      'https://www.instagram.com/p/DAbc_-1/?igsh=MWQ1&utm_source=qr',
      'https://www.instagram.com/p/DAbc_-1/',
    ],
    [' instagram.com/p/ABC ', 'https://www.instagram.com/p/ABC/'],
    ['http://m.instagram.com/p/ABC/', 'https://www.instagram.com/p/ABC/'],
    [
      'https://www.instagram.com/za_store0/p/ABC/',
      'https://www.instagram.com/p/ABC/',
    ],
    [
      'https://www.instagram.com/reels/ABC/',
      'https://www.instagram.com/reel/ABC/',
    ],
    [
      'https://www.instagram.com/share/reel/ABC',
      'https://www.instagram.com/share/reel/ABC/',
    ],
  ])('reads %s', (pasted, expected) => {
    expect(instagramPermalinkOf(pasted)).toBe(expected);
  });

  it.each([
    '',
    'not a link',
    'https://www.instagram.com/za_store0/',
    'https://www.instagram.com/stories/za_store0/123/',
    'https://instagram.com.evil.example/p/ABC/',
    'https://evil.example/instagram.com/p/ABC/',
    'https://www.instagram.com:8443/p/ABC/',
    'javascript:alert(1)//instagram.com/p/ABC/',
  ])('turns away %j', (pasted) => {
    expect(instagramPermalinkOf(pasted)).toBeNull();
  });
});

describe('isInstagramVideo', () => {
  it('knows a reel from a photo', () => {
    expect(isInstagramVideo('https://www.instagram.com/reel/ABC/')).toBe(true);
    expect(isInstagramVideo('https://www.instagram.com/share/reel/A/')).toBe(
      true,
    );
    expect(isInstagramVideo('https://www.instagram.com/p/ABC/')).toBe(false);
  });
});
