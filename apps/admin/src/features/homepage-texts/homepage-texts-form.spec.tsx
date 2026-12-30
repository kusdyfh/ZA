import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type * as ZaUi from '@za/ui';
import { DEFAULT_HOMEPAGE_TEXTS, type HomepageTexts } from '@za/shared';
import { HomepageTextsForm } from './homepage-texts-form';
import { useUpdateHomepageTextsMutation } from './api';

const showToastMock = jest.fn();

jest.mock('@za/ui', () => {
  const actual = jest.requireActual<typeof ZaUi>('@za/ui');
  return { ...actual, useToast: () => ({ showToast: showToastMock }) };
});

jest.mock('./api', () => ({ useUpdateHomepageTextsMutation: jest.fn() }));

const useUpdateMock = useUpdateHomepageTextsMutation as jest.Mock;

function mockSave(
  result: (texts: HomepageTexts) => Promise<unknown> = (texts) =>
    Promise.resolve({ texts, updatedAt: '2026-12-13T10:00:00.000Z' }),
) {
  const mutateAsync = jest.fn(result);
  useUpdateMock.mockReturnValue({ mutateAsync, isPending: false });
  return mutateAsync;
}

const originals = (): HomepageTexts => ({ ...DEFAULT_HOMEPAGE_TEXTS });

function renderForm(initial = originals(), updatedAt: string | null = null) {
  return render(<HomepageTextsForm initial={initial} updatedAt={updatedAt} />);
}

const section = (name: string) =>
  screen
    .getByRole('heading', { name })
    .closest('[id^="homepage-section-"]') as HTMLElement;

describe('HomepageTextsForm', () => {
  beforeEach(() => showToastMock.mockClear());

  it('shows every section with its current texts, ready for Arabic or English', () => {
    mockSave();
    renderForm();

    expect(
      screen.getByText('Showing the original texts — nothing saved yet.'),
    ).toBeInTheDocument();
    const wall = section('Art / Story Wall');
    const title = within(wall).getByLabelText('Heading');
    expect(title).toHaveValue('Art / Story Wall');
    expect(title).toHaveAttribute('dir', 'auto');
    expect(within(wall).getByLabelText('Quote panel: quote').tagName).toBe(
      'TEXTAREA',
    );
    // The book's words are the brand story now, written on their own page.
    expect(
      screen.queryByRole('heading', { name: 'The book (The ZA Edit)' }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Write the brand story' }),
    ).toHaveAttribute('href', '/brand-story');
    expect(
      screen.queryByText('You have unsaved changes.'),
    ).not.toBeInTheDocument();
  });

  it('shows the greeting card with its words as they are typed', async () => {
    mockSave();
    const user = userEvent.setup();
    renderForm();
    const card = within(section('Greeting card'));
    expect(card.getByRole('img')).toHaveAccessibleName(
      /Your daily dose of comfort$/,
    );

    const words = card.getByLabelText('The words in the middle');
    await user.clear(words);
    // Cleared, it goes back to the original.
    expect(card.getByRole('img')).toHaveAccessibleName(
      /Your daily dose of comfort$/,
    );
    await user.type(words, 'جرعتكِ اليومية');
    expect(card.getByRole('img')).toHaveAccessibleName(/جرعتكِ اليومية$/);
  });

  it('marks an edited text, shows its original and can restore it', async () => {
    mockSave();
    const user = userEvent.setup();
    renderForm();

    const title = within(section('Art / Story Wall')).getByLabelText('Heading');
    await user.clear(title);
    await user.type(title, 'جدار الفن');

    expect(screen.getByText('You have unsaved changes.')).toBeInTheDocument();
    expect(screen.getByText('Original: Art / Story Wall')).toBeInTheDocument();
    expect(
      within(section('Art / Story Wall')).getByText('1 edited'),
    ).toBeInTheDocument();

    await user.click(
      screen.getByRole('button', { name: 'Restore original: Heading' }),
    );

    expect(title).toHaveValue('Art / Story Wall');
    expect(
      screen.queryByText('You have unsaved changes.'),
    ).not.toBeInTheDocument();
  });

  it('says a cleared text falls back to its original', async () => {
    mockSave();
    const user = userEvent.setup();
    renderForm();

    await user.clear(within(section('Top banner')).getByLabelText('Button'));

    expect(
      screen.getByText('Empty — the store will show the original: Shop now'),
    ).toBeInTheDocument();
  });

  it('saves every text at once and confirms', async () => {
    const mutateAsync = mockSave();
    const user = userEvent.setup();
    renderForm();

    const title = within(section('Join the club')).getByLabelText('Title');
    await user.clear(title);
    await user.type(title, 'جديدنا أولًا بأول');
    await user.click(screen.getAllByRole('button', { name: 'Save texts' })[0]!);

    expect(mutateAsync).toHaveBeenCalledTimes(1);
    const sent = mutateAsync.mock.calls[0]![0];
    expect(Object.keys(sent)).toHaveLength(
      Object.keys(DEFAULT_HOMEPAGE_TEXTS).length,
    );
    expect(sent['collaborate.title']).toBe('جديدنا أولًا بأول');
    expect(sent['hero.title']).toBe('Find your fit.');
    expect(showToastMock).toHaveBeenCalledWith(
      expect.objectContaining({
        tone: 'success',
        title: 'Homepage texts saved',
      }),
    );
    expect(
      screen.queryByText('You have unsaved changes.'),
    ).not.toBeInTheDocument();
    expect(screen.getByText(/^Last saved /)).toBeInTheDocument();
  });

  it('keeps the edits and explains when saving fails', async () => {
    mockSave(() => Promise.reject(new Error('offline')));
    const user = userEvent.setup();
    renderForm();

    const caption = within(section('Rotating Artwork')).getByLabelText(
      'Slide 1 caption',
    );
    await user.clear(caption);
    await user.type(caption, 'لمعة وبريق');
    await user.click(screen.getAllByRole('button', { name: 'Save texts' })[0]!);

    expect(showToastMock).toHaveBeenCalledWith(
      expect.objectContaining({
        tone: 'danger',
        title: "Couldn't save the texts",
      }),
    );
    expect(caption).toHaveValue('لمعة وبريق');
    expect(screen.getByText('You have unsaved changes.')).toBeInTheDocument();
  });

  it('restores a whole section, and discards unsaved changes', async () => {
    mockSave();
    const user = userEvent.setup();
    const saved = {
      ...originals(),
      'collaborate.title': 'عندك جمهور؟',
      'collaborate.button': 'أرسل',
    };
    renderForm(saved, '2026-12-12T09:00:00.000Z');

    const invitation = section('Join the club');
    expect(within(invitation).getByText('2 edited')).toBeInTheDocument();
    await user.click(
      within(invitation).getByRole('button', { name: 'Restore this section' }),
    );

    expect(within(invitation).getByLabelText('Title')).toHaveValue(
      "Have an audience? Let's work together.",
    );
    expect(within(invitation).getByLabelText('Button')).toHaveValue(
      'Count me in',
    );
    expect(screen.getByText('You have unsaved changes.')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Discard changes' }));

    expect(within(invitation).getByLabelText('Title')).toHaveValue(
      'عندك جمهور؟',
    );
    expect(
      screen.queryByText('You have unsaved changes.'),
    ).not.toBeInTheDocument();
  });
});
