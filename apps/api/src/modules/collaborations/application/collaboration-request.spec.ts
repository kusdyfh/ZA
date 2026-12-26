import {
  readCollaborationRequest,
  readSocialAccount,
  socialAccountUrl,
  type SocialPlatform,
} from '@za/shared';

/** What the store's form and the API both make of what someone typed. */
describe('readSocialAccount', () => {
  it.each<[SocialPlatform, string, string]>([
    ['instagram', '@Sara.Style', 'https://www.instagram.com/sara.style'],
    ['tiktok', 'sara_style', 'https://www.tiktok.com/@sara_style'],
    // A dot doesn't make a username a website.
    ['instagram', 'za.store', 'https://www.instagram.com/za.store'],
    ['youtube', '@قناة', 'https://www.youtube.com/@قناة'],
    // Copied from a phone, inside invisible direction marks.
    ['x', '\u2068@sara\u2069', 'https://x.com/sara'],
  ])('takes a username on %s: %s', (platform, typed, url) => {
    const account = readSocialAccount(platform, typed);
    expect(account?.platform).toBe(platform);
    expect(account && socialAccountUrl(account)).toBe(url);
  });

  it.each<[string, SocialPlatform, string]>([
    [
      'https://www.instagram.com/Sara.Style?igsh=abc&utm_source=qr',
      'instagram',
      'sara.style',
    ],
    ['instagram.com/sara/reels/', 'instagram', 'sara'],
    ['https://www.tiktok.com/@sara?_t=1&_r=1', 'tiktok', 'sara'],
    ['https://www.snapchat.com/add/sara', 'snapchat', 'sara'],
    ['https://snapchat.com/@sara', 'snapchat', 'sara'],
    ['https://ar-ar.facebook.com/sara.page', 'facebook', 'sara.page'],
    [
      'https://www.facebook.com/profile.php?id=100012345',
      'facebook',
      '100012345',
    ],
    ['twitter.com/sara', 'x', 'sara'],
    ['https://www.youtube.com/@%D9%82%D9%86%D8%A7%D8%A9', 'youtube', 'قناة'],
    ['t.me/sara_channel', 'telegram', 'sara_channel'],
    ['https://www.threads.net/@sara', 'threads', 'sara'],
  ])(
    'takes a link to a page, whatever network was chosen: %s',
    (typed, platform, username) => {
      for (const chosen of ['instagram', 'youtube'] as const) {
        expect(readSocialAccount(chosen, typed)).toEqual({
          platform,
          username,
        });
      }
    },
  );

  it.each([
    '',
    '@',
    '...',
    'sara style',
    'سارة',
    // Not a page of theirs.
    'https://www.instagram.com/p/ABC/',
    'https://www.instagram.com/reel/ABC/',
    'https://www.facebook.com/share/1AbC/',
    'https://www.tiktok.com/',
    // Leads somewhere the store can't tell.
    'https://vm.tiktok.com/ZM123/',
    'https://l.instagram.com/?u=https://evil.example',
    'https://www.facebook.com/l.php?u=https://evil.example',
    'https://x.com/i/redirect?url=evil',
    'https://evil.example/instagram.com/sara',
    'https://instagram.com.evil.example/sara',
    'javascript:alert(1)',
    'https://www.instagram.com/%E0%A4%A',
    'a'.repeat(301),
  ])('takes nothing else: %s', (typed) => {
    expect(readSocialAccount('instagram', typed)).toBeNull();
  });
});

describe('readCollaborationRequest', () => {
  const typed = {
    email: ' Sara@Example.com ',
    platform: 'instagram',
    account: 'https://www.tiktok.com/@Sara',
    followers: 100_000,
  } as const;

  it('reads a whole request, cleaned', () => {
    expect(readCollaborationRequest(typed)).toEqual({
      request: {
        email: 'sara@example.com',
        platform: 'tiktok',
        username: 'sara',
        followers: 100_000,
      },
      invalid: [],
    });
  });

  it('names everything that needs correcting', () => {
    expect(
      readCollaborationRequest({
        email: 'sara',
        platform: 'instagram',
        account: '',
        followers: null,
      }),
    ).toEqual({ request: null, invalid: ['email', 'account', 'followers'] });
    expect(
      readCollaborationRequest({ ...typed, followers: 123 }).invalid,
    ).toEqual(['followers']);
  });

  it('counts the smallest range as an answer', () => {
    expect(
      readCollaborationRequest({ ...typed, followers: 0 }).request?.followers,
    ).toBe(0);
  });

  it.each([
    // A second address, or an extra recipient, once in a mailto: link.
    'a@x.com,b@y.com',
    'a,b@x.com',
    'a@x.com?bcc=b%40y.com',
    'a@x.com&bcc=b',
    'sara@localhost',
    'سارة@example.com',
  ])('takes one plain email address only: %s', (email) => {
    expect(readCollaborationRequest({ ...typed, email }).invalid).toEqual([
      'email',
    ]);
  });

  it('takes an address copied with invisible marks around it', () => {
    expect(
      readCollaborationRequest({ ...typed, email: '\u202asara@x.com\u202c' })
        .request?.email,
    ).toBe('sara@x.com');
  });
});
