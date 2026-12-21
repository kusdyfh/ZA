import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type * as ZaUi from '@za/ui';
import { DEFAULT_BRAND_STORY, type BrandStory } from '@za/shared';
import { BrandStoryForm } from './brand-story-form';
import { useUpdateBrandStoryMutation } from './api';

const showToastMock = jest.fn();

jest.mock('@za/ui', () => {
  const actual = jest.requireActual<typeof ZaUi>('@za/ui');
  return { ...actual, useToast: () => ({ showToast: showToastMock }) };
});

jest.mock('./api', () => ({ useUpdateBrandStoryMutation: jest.fn() }));

const useUpdateMock = useUpdateBrandStoryMutation as jest.Mock;

function mockSave(
  result: (story: BrandStory) => Promise<unknown> = (story) =>
    Promise.resolve({ story, updatedAt: '2026-12-19T10:00:00.000Z' }),
) {
  const mutateAsync = jest.fn(result);
  useUpdateMock.mockReturnValue({ mutateAsync, isPending: false });
  return mutateAsync;
}

const example = (): BrandStory => ({
  ...DEFAULT_BRAND_STORY,
  pages: DEFAULT_BRAND_STORY.pages.map((page) => ({ ...page })),
});

function renderForm(initial = example(), updatedAt: string | null = null) {
  return render(<BrandStoryForm initial={initial} updatedAt={updatedAt} />);
}

const page = (n: number) =>
  screen.getByRole('region', { name: new RegExp(`^Page ${n}\\b`) });

const saveButton = () =>
  screen.getAllByRole('button', { name: 'Save the story' })[0]!;

describe('BrandStoryForm', () => {
  beforeEach(() => showToastMock.mockClear());

  it('lays the story out like the book: cover, pages in order, ending', () => {
    mockSave();
    renderForm();

    expect(
      screen.getByText('Showing the example story — nothing saved yet.'),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('switch', { name: 'Show the book on the homepage' }),
    ).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByLabelText('Cover: title')).toHaveValue('Our Story');
    expect(screen.getByLabelText('Cover: title')).toHaveAttribute(
      'dir',
      'auto',
    );
    expect(within(page(1)).getByLabelText('Title')).toHaveValue(
      'Where it began',
    );
    expect(within(page(1)).getByText(/right-hand page/)).toBeInTheDocument();
    expect(within(page(2)).getByText(/left-hand page/)).toBeInTheDocument();
    expect(within(page(3)).getByLabelText('Text').tagName).toBe('TEXTAREA');
    expect(screen.getByLabelText('Closing quote').tagName).toBe('TEXTAREA');
    expect(
      screen.getByText(
        '3 of 12 pages, in reading order. A page needs a title or a text.',
      ),
    ).toBeInTheDocument();
  });

  it('adds, moves and removes pages, then saves the story whole', async () => {
    const mutateAsync = mockSave();
    const user = userEvent.setup();
    renderForm();

    await user.click(screen.getByRole('button', { name: 'Add a page' }));
    await user.type(within(page(4)).getByLabelText('Title'), 'الفصل الرابع');
    await user.type(
      within(page(4)).getByLabelText('Text'),
      'سطر أول{Enter}سطر ثانٍ',
    );
    await user.click(screen.getByRole('button', { name: 'Move page 4 up' }));
    await user.click(screen.getByRole('button', { name: 'Remove page 1' }));
    expect(screen.getByText('You have unsaved changes.')).toBeInTheDocument();

    await user.click(saveButton());

    expect(mutateAsync).toHaveBeenCalledTimes(1);
    const sent = mutateAsync.mock.calls[0]![0];
    expect(sent.pages.map((p) => p.title)).toEqual([
      'Made for real days',
      'الفصل الرابع',
      'Yours, every day',
    ]);
    expect(sent.pages[1]!.text).toBe('سطر أول\nسطر ثانٍ');
    expect(sent.coverTitle).toBe('Our Story');
    expect(showToastMock).toHaveBeenCalledWith(
      expect.objectContaining({ tone: 'success', title: 'Brand story saved' }),
    );
    expect(
      screen.queryByText('You have unsaved changes.'),
    ).not.toBeInTheDocument();
  });

  it("won't save a page with neither a title nor a text", async () => {
    const mutateAsync = mockSave();
    const user = userEvent.setup();
    renderForm();

    await user.click(screen.getByRole('button', { name: 'Add a page' }));
    await user.click(saveButton());

    expect(mutateAsync).not.toHaveBeenCalled();
    expect(
      within(page(4)).getByText(
        'Write a title or a text, or remove this page.',
      ),
    ).toBeInTheDocument();
    expect(showToastMock).toHaveBeenCalledWith(
      expect.objectContaining({ tone: 'danger' }),
    );
  });

  it('keeps at least one page and at most twelve', async () => {
    mockSave();
    const user = userEvent.setup();
    renderForm({
      ...example(),
      pages: [{ eyebrow: '', title: 'Only page', text: '' }],
    });

    expect(
      screen.getByRole('button', { name: 'Remove page 1' }),
    ).toBeDisabled();
    for (let added = 0; added < 11; added += 1) {
      await user.click(screen.getByRole('button', { name: 'Add a page' }));
    }
    expect(screen.getByRole('button', { name: 'Add a page' })).toBeDisabled();
    expect(
      screen.getByText('The book holds up to 12 pages.'),
    ).toBeInTheDocument();
  });

  it('says which texts the store hides when empty, and which it fills in', async () => {
    mockSave();
    const user = userEvent.setup();
    renderForm();

    await user.clear(screen.getByLabelText('Last page: shop button'));
    await user.clear(screen.getByLabelText('Cover: title'));

    expect(
      screen.getAllByText('Empty — not shown in the book.').length,
    ).toBeGreaterThan(0);
    expect(
      screen.getByText('Empty — the store will show the original: Our Story'),
    ).toBeInTheDocument();
  });

  it('switches the book off, and discards unsaved changes', async () => {
    const mutateAsync = mockSave();
    const user = userEvent.setup();
    renderForm();

    await user.click(
      screen.getByRole('switch', { name: 'Show the book on the homepage' }),
    );
    expect(screen.getByText(/The book is hidden/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Discard changes' }));
    expect(
      screen.getByRole('switch', { name: 'Show the book on the homepage' }),
    ).toHaveAttribute('aria-checked', 'true');

    await user.click(
      screen.getByRole('switch', { name: 'Show the book on the homepage' }),
    );
    await user.click(saveButton());
    expect(mutateAsync.mock.calls[0]![0].enabled).toBe(false);
  });

  it('shows which pages face each other once the book is open', () => {
    mockSave();
    renderForm({
      ...example(),
      pages: [
        { eyebrow: '', title: 'One', text: '' },
        { eyebrow: '', title: 'Two', text: '' },
      ],
    });

    const spreads = within(
      screen.getByRole('list', { name: 'How the book opens' }),
    )
      .getAllByRole('listitem')
      .map((spread) => spread.textContent);
    expect(spreads).toEqual([
      expect.stringContaining('Cover'),
      expect.stringMatching(/Inside cover.*Page 1/),
      expect.stringMatching(/Page 2.*Decoration/),
      expect.stringMatching(/Quote.*Last page/),
    ]);
  });
});
