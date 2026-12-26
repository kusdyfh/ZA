import { render, screen } from '@testing-library/react';
import type { InstagramFraming } from '@za/shared';
import { API_BASE_URL } from '@/lib/config';
import { normalizeInstagramPosts, type InstagramPost } from './instagram-posts';
import { InstagramSection } from './instagram-section';

const ACCOUNT = {
  url: 'https://www.instagram.com/za_store0/',
  handle: '@za_store0',
};

function post(
  id: string,
  isVideo = false,
  framing: InstagramFraming | null = null,
): InstagramPost {
  return {
    id,
    permalink: `https://www.instagram.com/p/${id}/`,
    isVideo,
    imageUrl: `https://api.zastore.app/v1/storefront/instagram/media/${id}`,
    framing,
  };
}

function renderSection(posts: InstagramPost[]) {
  return render(
    <InstagramSection
      account={ACCOUNT}
      title="Follow along"
      buttonLabel="Follow us on Instagram"
      posts={posts}
    />,
  );
}

describe('InstagramSection', () => {
  it('shows the posts, each opening on Instagram, with tiles for the squares left over', () => {
    const { container } = renderSection([post('p1'), post('p2', true)]);

    const links = screen
      .getAllByRole('listitem')
      .map((tile) => tile.querySelector('a'));
    expect(links.map((link) => link?.getAttribute('href'))).toEqual([
      'https://www.instagram.com/p/p1/',
      'https://www.instagram.com/p/p2/',
    ]);
    for (const link of links) {
      expect(link).toHaveAttribute('target', '_blank');
      expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    }
    expect(screen.getAllByText('Video')).toHaveLength(1);
    // Two decorative squares fill the grid, hidden from screen readers.
    expect(container.querySelectorAll('li[aria-hidden="true"]')).toHaveLength(
      2,
    );
  });

  it('fills the square with a picture that wasn’t moved or zoomed', () => {
    renderSection([post('p1')]);

    const picture = screen.getByAltText('Instagram post');
    expect(picture).toHaveClass('object-cover');
    expect(picture.parentElement).toHaveStyle({
      left: '0',
      top: '0',
      width: '100%',
      height: '100%',
    });
    expect(picture).toHaveAttribute(
      'sizes',
      '(min-width: 1152px) 276px, (min-width: 640px) 25vw, 50vw',
    );
  });

  it('places a picture the way staff moved and zoomed it, sharp enough for its size', () => {
    renderSection([
      post('p1', false, { zoom: 1.5, offsetX: 10, offsetY: -20 }),
    ]);

    const picture = screen.getByAltText('Instagram post');
    expect(picture).toHaveClass('object-contain');
    // 1.5 squares wide with its middle at 60%, so it starts at 60 − 75 = −15%.
    // The box is ten times as tall, with its middle at 30%.
    expect(picture.parentElement).toHaveStyle({
      left: '-15%',
      top: '-720%',
      width: '150%',
      height: '1500%',
    });
    expect(picture).toHaveAttribute(
      'sizes',
      '(min-width: 1152px) 414px, (min-width: 640px) 38vw, 75vw',
    );
  });

  it('shows no more than four posts', () => {
    renderSection(['1', '2', '3', '4', '5'].map((id) => post(id)));

    expect(screen.getAllByRole('listitem')).toHaveLength(4);
  });

  it('shows the decorative tiles alone when there are no posts', () => {
    renderSection([]);

    expect(screen.queryByRole('list')).not.toBeInTheDocument();
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: '@za_store0' })).toHaveAttribute(
      'href',
      ACCOUNT.url,
    );
    expect(
      screen.getByRole('link', { name: /Follow us on Instagram/ }),
    ).toHaveAttribute('href', ACCOUNT.url);
  });
});

describe('normalizeInstagramPosts', () => {
  const good = {
    id: 'p1',
    permalink: 'https://www.instagram.com/reel/ABC/',
    isVideo: true,
    addedAt: '2026-12-26T10:00:00.000Z',
    imagePath: '/storefront/instagram/media/p1',
    framing: { zoom: 1.2, offsetX: 0, offsetY: 8.5 },
  };

  it('reads the posts, with each picture on the API', () => {
    expect(normalizeInstagramPosts([good])).toEqual([
      {
        id: 'p1',
        permalink: 'https://www.instagram.com/reel/ABC/',
        isVideo: true,
        imageUrl: `${API_BASE_URL}/storefront/instagram/media/p1`,
        framing: { zoom: 1.2, offsetX: 0, offsetY: 8.5 },
      },
    ]);
  });

  it.each([
    undefined,
    null,
    'middle',
    { zoom: 1.2 },
    { zoom: 0, offsetX: 0, offsetY: 0 },
    { zoom: 1, offsetX: Number.NaN, offsetY: 0 },
    { zoom: 1, offsetX: 0, offsetY: 9999 },
    { zoom: '1', offsetX: 0, offsetY: 0 },
  ])('fills the square when the framing is %j', (framing) => {
    expect(normalizeInstagramPosts([{ ...good, framing }])).toMatchObject([
      { id: 'p1', framing: null },
    ]);
  });

  it('leaves out anything else, and posts that link off Instagram or point their picture elsewhere', () => {
    expect(normalizeInstagramPosts(undefined)).toEqual([]);
    expect(
      normalizeInstagramPosts([
        { ...good, permalink: 'https://www.instagram.com.evil.example/p/B/' },
        { ...good, permalink: 'javascript:alert(1)' },
        { ...good, imagePath: 'https://evil.example/c.jpg' },
        { ...good, imagePath: '/storefront/instagram/media/../../admin' },
        'nonsense',
      ]),
    ).toEqual([]);
  });
});
