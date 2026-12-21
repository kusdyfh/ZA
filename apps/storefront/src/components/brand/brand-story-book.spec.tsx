import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { DEFAULT_BRAND_STORY, type BrandStory } from '@za/shared';
import { BrandStoryBook } from './brand-story-book';

const story = (changes: Partial<BrandStory> = {}): BrandStory => ({
  ...DEFAULT_BRAND_STORY,
  ...changes,
});

const open = (user: ReturnType<typeof userEvent.setup>) =>
  user.click(screen.getByRole('button', { name: /open the book/i }));

const next = (user: ReturnType<typeof userEvent.setup>) =>
  user.click(screen.getByRole('button', { name: 'Next page' }));

/** The text of the page faces showing now (the others are inert). */
function showing(): string {
  return Array.from(
    document.querySelectorAll<HTMLElement>('[aria-roledescription="book"] *'),
  )
    .filter(
      (element) =>
        element.childElementCount === 0 && !element.closest('[inert]'),
    )
    .map((element) => element.textContent ?? '')
    .join(' ');
}

describe('BrandStoryBook', () => {
  it('shows no products: only words, the cover first', () => {
    render(<BrandStoryBook story={story()} />);

    expect(
      screen.getByRole('heading', { level: 2, name: 'Our Story' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Turn the page')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /open the book/i }),
    ).toBeInTheDocument();
    expect(screen.getByText('Tap or swipe the cover to open')).toBeVisible();
    expect(
      screen
        .queryAllByRole('link', { hidden: true })
        .filter((link) => link.getAttribute('href')?.startsWith('/products/')),
    ).toEqual([]);
  });

  it('renders nothing when the book is switched off, or has no pages', () => {
    const { container, rerender } = render(
      <BrandStoryBook story={story({ enabled: false })} />,
    );
    expect(container).toBeEmptyDOMElement();

    rerender(<BrandStoryBook story={story({ pages: [] })} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('tells the story page by page, the quote facing the last page', async () => {
    const user = userEvent.setup();
    render(<BrandStoryBook story={story()} />);

    await open(user);
    expect(showing()).toContain('for long shifts');
    expect(showing()).toContain('Where it began');

    await next(user);
    expect(showing()).toContain('Made for real days');
    expect(showing()).toContain('Yours, every day');

    await next(user);
    expect(showing()).toContain('Clothes that show up for you');
    expect(
      screen.getByRole('link', { name: 'Shop the collection' }),
    ).toHaveAttribute('href', '/shop');
    expect(screen.getByRole('button', { name: 'Next page' })).toBeDisabled();
  });

  it('shows the texts written in the admin, each in its own direction', async () => {
    const user = userEvent.setup();
    render(
      <BrandStoryBook
        story={story({
          eyebrow: 'قلّبي الصفحات',
          title: 'حكايتنا',
          coverTitle: 'قصة ZA',
          coverHint: 'اضغطي على الغلاف',
          pages: [
            {
              eyebrow: 'الفصل الأول',
              title: 'البداية',
              text: 'بدأنا من فكرة بسيطة.\nثم كبرت.',
            },
          ],
        })}
      />,
    );

    expect(
      screen.getByRole('heading', { level: 2, name: 'حكايتنا' }),
    ).toHaveAttribute('dir', 'auto');
    expect(screen.getByText('اضغطي على الغلاف')).toBeInTheDocument();
    expect(
      screen.getByRole('group', { name: 'قصة ZA — ZA Store' }),
    ).toBeInTheDocument();

    await open(user);
    expect(
      screen.getByRole('heading', { level: 3, name: 'البداية' }),
    ).toHaveAttribute('dir', 'auto');
    const passage = screen.getByText(/بدأنا من فكرة بسيطة/);
    expect(passage).toHaveAttribute('dir', 'auto');
    // Line breaks written in the admin stay.
    expect(passage).toHaveClass('whitespace-pre-line');
    expect(screen.getByText('الفصل الأول')).toBeInTheDocument();
  });

  it('leaves out every optional text left empty', async () => {
    const user = userEvent.setup();
    render(
      <BrandStoryBook
        story={story({
          eyebrow: '',
          title: '',
          coverSubtitle: '',
          insideCover: '',
          quote: '',
          endTitle: '',
          shopButton: '',
          pages: [{ eyebrow: '', title: '', text: 'Just a passage.' }],
        })}
      />,
    );

    expect(screen.queryByRole('heading', { level: 2 })).not.toBeInTheDocument();
    expect(
      screen.getByRole('group', { name: DEFAULT_BRAND_STORY.coverTitle }),
    ).toBeInTheDocument();

    await open(user);
    expect(screen.getByText('Just a passage.')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { level: 3 })).not.toBeInTheDocument();

    await next(user);
    expect(screen.queryByText(/Clothes that show up/)).not.toBeInTheDocument();
    expect(
      screen.queryByRole('link', { name: /shop/i }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Read again' }),
    ).toBeInTheDocument();
  });

  it('fills a sheet with a decorative page when the pages leave one side over', async () => {
    const user = userEvent.setup();
    render(
      <BrandStoryBook
        story={story({
          pages: [
            { eyebrow: '', title: 'One', text: '' },
            { eyebrow: '', title: 'Two', text: '' },
          ],
        })}
      />,
    );

    // Inside cover | One, Two | decoration, quote | last page.
    await open(user);
    await next(user);
    expect(showing()).toContain('Two');
    expect(showing()).not.toContain('Clothes that show up');
    await next(user);
    expect(showing()).toContain('Clothes that show up');
    expect(screen.getByRole('button', { name: 'Next page' })).toBeDisabled();
  });

  it('closes again from the last page', async () => {
    const user = userEvent.setup();
    render(<BrandStoryBook story={story()} />);

    await open(user);
    await next(user);
    await next(user);
    await user.click(screen.getByRole('button', { name: 'Read again' }));

    expect(
      screen.getByRole('button', { name: /open the book/i }),
    ).toBeInTheDocument();
  });

  it('draws the logo on the cover and inside it as shapes, not an image', () => {
    // On phones the book shrinks as it opens, and an image logo blinked
    // while the browser decoded it again at the new size.
    const { container } = render(<BrandStoryBook story={story()} />);

    expect(
      container.querySelectorAll('svg[aria-label="ZA Store"]'),
    ).toHaveLength(2);
    expect(container.querySelector('img[alt="ZA Store"]')).toBeNull();
  });
});
