import { render, screen } from '@testing-library/react';
import { API_BASE_URL } from '@/lib/config';
import { normalizeInstagramPosts, type InstagramPost } from './instagram-posts';
import { InstagramSection } from './instagram-section';

const ACCOUNT = {
  url: 'https://www.instagram.com/za_store0/',
  handle: '@za_store0',
};

function post(id: string, isVideo = false): InstagramPost {
  return {
    id,
    permalink: `https://www.instagram.com/p/${id}/`,
    isVideo,
    imageUrl: `https://api.zastore.app/v1/storefront/instagram/media/${id}`,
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
  };

  it('reads the posts, with each picture on the API', () => {
    expect(normalizeInstagramPosts([good])).toEqual([
      {
        id: 'p1',
        permalink: 'https://www.instagram.com/reel/ABC/',
        isVideo: true,
        imageUrl: `${API_BASE_URL}/storefront/instagram/media/p1`,
      },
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
