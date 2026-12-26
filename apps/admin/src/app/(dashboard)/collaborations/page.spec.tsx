import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type * as ZaUi from '@za/ui';
import {
  useCollaborationCountsQuery,
  useCollaborationsQuery,
  useDeleteCollaborationMutation,
  useUpdateCollaborationMutation,
  type Collaboration,
} from '@/features/collaborations/api';
import { ApiError } from '@/lib/api/client';
import { LocaleProvider } from '@/lib/i18n';
import CollaborationsPage from './page';

const showToastMock = jest.fn();

jest.mock('@za/ui', () => {
  const actual = jest.requireActual<typeof ZaUi>('@za/ui');
  return { ...actual, useToast: () => ({ showToast: showToastMock }) };
});

jest.mock('@/features/collaborations/api', () => ({
  useCollaborationsQuery: jest.fn(),
  useCollaborationCountsQuery: jest.fn(),
  useUpdateCollaborationMutation: jest.fn(),
  useDeleteCollaborationMutation: jest.fn(),
}));

const listMock = useCollaborationsQuery as jest.Mock;
const countsMock = useCollaborationCountsQuery as jest.Mock;

const sara: Collaboration = {
  id: 'request-1',
  email: 'sara@example.com',
  platform: 'instagram',
  username: 'sara.style',
  followers: 100_000,
  status: 'NEW',
  note: '',
  requestedAt: '2026-12-26T10:00:00.000Z',
};

const omar: Collaboration = {
  ...sara,
  id: 'request-2',
  email: 'omar@example.com',
  platform: 'tiktok',
  username: 'omar',
  followers: 0,
  status: 'CONTACTED',
  note: 'Two videos in January',
};

function listing(rows: Collaboration[], total = rows.length) {
  return {
    data: {
      data: rows,
      meta: {
        page: 1,
        limit: 20,
        total,
        totalPages: Math.max(1, Math.ceil(total / 20)),
      },
    },
    isLoading: false,
    isPlaceholderData: false,
    error: null,
  };
}

const lastQuery = () =>
  (listMock.mock.lastCall as [Record<string, unknown>])[0];
const card = (name: string) => screen.getByRole('article', { name });

describe('CollaborationsPage', () => {
  const update = jest.fn();
  const remove = jest.fn();

  beforeEach(() => {
    showToastMock.mockClear();
    update.mockReset().mockResolvedValue(sara);
    remove.mockReset().mockResolvedValue(undefined);
    listMock.mockReset().mockReturnValue(listing([sara, omar]));
    countsMock.mockReset().mockReturnValue({
      data: { NEW: 1, CONTACTED: 1, AGREED: 0, DECLINED: 0 },
    });
    (useUpdateCollaborationMutation as jest.Mock).mockReturnValue({
      mutateAsync: update,
      isPending: false,
    });
    (useDeleteCollaborationMutation as jest.Mock).mockReturnValue({
      mutateAsync: remove,
      isPending: false,
    });
  });

  it('shows who asked, how to reach them, and what staff wrote', () => {
    render(<CollaborationsPage />);

    const first = within(card('@sara.style'));
    expect(
      first.getByRole('link', { name: '@sara.style (opens Instagram)' }),
    ).toHaveAttribute('href', 'https://www.instagram.com/sara.style');
    expect(first.getByText('100K – 500K followers')).toBeInTheDocument();
    expect(first.getByText('sara@example.com')).toBeInTheDocument();
    expect(first.getByText('26 Dec 2026')).toBeInTheDocument();
    expect(first.getByLabelText('Status of @sara.style')).toHaveValue('NEW');

    const second = within(card('@omar'));
    expect(
      second.getByRole('link', { name: '@omar (opens TikTok)' }),
    ).toHaveAttribute('href', 'https://www.tiktok.com/@omar');
    expect(second.getByText('Under 10K followers')).toBeInTheDocument();
    expect(second.getByText('Two videos in January')).toBeInTheDocument();
  });

  it('starts an email to them, with its opening written', () => {
    render(<CollaborationsPage />);

    const link = within(card('@sara.style')).getByRole('link', {
      name: 'Write an email',
    });
    const url = new URL(link.getAttribute('href')!);
    expect(url.protocol).toBe('mailto:');
    expect(url.pathname).toBe('sara@example.com');
    expect(url.searchParams.get('subject')).toBe(
      'Working together with ZA Store',
    );
    expect(url.searchParams.get('body')).toContain('@sara.style');
  });

  it('counts each status in its tab, and asks only for that one', async () => {
    const user = userEvent.setup();
    render(<CollaborationsPage />);
    expect(lastQuery()).toMatchObject({ status: undefined, page: 1 });

    expect(screen.getByRole('tab', { name: 'All (2)' })).toBeInTheDocument();
    await user.click(screen.getByRole('tab', { name: 'New (1)' }));

    expect(lastQuery()).toMatchObject({ status: 'NEW', page: 1 });
  });

  it('searches, and puts the biggest audiences first', async () => {
    const user = userEvent.setup();
    render(<CollaborationsPage />);

    await user.selectOptions(
      screen.getByLabelText('Order'),
      'Most followers first',
    );
    await user.type(screen.getByLabelText('Search the requests'), ' sara ');

    await waitFor(() =>
      expect(lastQuery()).toMatchObject({
        search: 'sara',
        sort: 'followers:desc',
      }),
    );
  });

  it('moves a request to another status', async () => {
    const user = userEvent.setup();
    render(<CollaborationsPage />);

    await user.selectOptions(
      screen.getByLabelText('Status of @sara.style'),
      'Agreed',
    );

    expect(update).toHaveBeenCalledWith({ id: 'request-1', status: 'AGREED' });
    expect(showToastMock).toHaveBeenCalledWith({
      tone: 'success',
      title: 'Moved to “Agreed”',
    });
  });

  it('says why when a change is refused', async () => {
    update.mockRejectedValue(
      new ApiError('COLLABORATION_NOT_FOUND', 'It is gone.', 404),
    );
    const user = userEvent.setup();
    render(<CollaborationsPage />);

    await user.selectOptions(
      screen.getByLabelText('Status of @sara.style'),
      'Contacted',
    );

    expect(showToastMock).toHaveBeenCalledWith({
      tone: 'danger',
      title: "Couldn't save",
      description: 'It is gone.',
    });
  });

  it('writes a note, and changes one already there', async () => {
    const user = userEvent.setup();
    render(<CollaborationsPage />);

    await user.click(
      within(card('@sara.style')).getByRole('button', { name: 'Add a note' }),
    );
    const note = screen.getByLabelText('Note');
    expect(note).toHaveFocus();
    await user.type(note, 'Asked for a price list');
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(update).toHaveBeenCalledWith({
      id: 'request-1',
      note: 'Asked for a price list',
    });
    expect(screen.queryByLabelText('Note')).not.toBeInTheDocument();

    await user.click(
      within(card('@omar')).getByRole('button', { name: 'Edit note' }),
    );
    expect(screen.getByLabelText('Note')).toHaveValue('Two videos in January');
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(update).toHaveBeenCalledTimes(1);
    expect(screen.getByText('Two videos in January')).toBeInTheDocument();
  });

  it('deletes only after asking', async () => {
    const user = userEvent.setup();
    render(<CollaborationsPage />);
    const deleteSara = () =>
      user.click(
        screen.getByRole('button', {
          name: 'Delete the request of @sara.style',
        }),
      );

    await deleteSara();
    const dialog = within(screen.getByRole('dialog'));
    expect(dialog.getByText(/@sara\.style/)).toBeInTheDocument();
    await user.click(dialog.getByRole('button', { name: 'Cancel' }));
    expect(remove).not.toHaveBeenCalled();

    await deleteSara();
    await user.click(
      within(screen.getByRole('dialog')).getByRole('button', {
        name: 'Delete',
      }),
    );
    expect(remove).toHaveBeenCalledWith('request-1');
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    );
  });

  it('copies the link to send to someone, and an email', async () => {
    const user = userEvent.setup();
    render(<CollaborationsPage />);

    await user.click(screen.getByRole('button', { name: 'Copy link' }));
    expect(await navigator.clipboard.readText()).toBe(
      'http://localhost:3000/collaborate',
    );
    await user.click(
      within(card('@sara.style')).getByRole('button', { name: 'Copy email' }),
    );
    expect(await navigator.clipboard.readText()).toBe('sara@example.com');
    expect(showToastMock).toHaveBeenLastCalledWith({
      tone: 'success',
      title: 'Email copied',
    });
  });

  it('goes back a page when the last one is emptied', async () => {
    listMock.mockImplementation(({ page }: { page: number }) =>
      page === 2 ? listing([], 20) : listing([sara], 21),
    );
    const user = userEvent.setup();
    render(<CollaborationsPage />);
    await user.click(screen.getByRole('button', { name: /next/i }));

    await waitFor(() => expect(lastQuery()).toMatchObject({ page: 1 }));
    expect(card('@sara.style')).toBeInTheDocument();
  });

  it('tells an empty page from a search that found nothing', async () => {
    listMock.mockReturnValue(listing([]));
    countsMock.mockReturnValue({ data: undefined });
    const user = userEvent.setup();
    render(<CollaborationsPage />);
    expect(screen.getByText('No requests yet')).toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: 'Agreed' }));
    expect(screen.getByText('No requests match')).toBeInTheDocument();
  });

  it('explains when staff may not see it, and when it could not load', () => {
    listMock.mockReturnValue({
      data: undefined,
      isLoading: false,
      error: new ApiError('FORBIDDEN', 'No.', 403),
    });
    const { unmount } = render(<CollaborationsPage />);
    expect(screen.queryByText('Invitation link')).not.toBeInTheDocument();
    unmount();

    listMock.mockReturnValue({
      data: undefined,
      isLoading: false,
      error: new ApiError('INTERNAL_SERVER_ERROR', 'The server fell.', 500),
    });
    render(<CollaborationsPage />);
    expect(screen.getByText('Couldn’t load the requests')).toBeInTheDocument();
    expect(screen.getByText('The server fell.')).toBeInTheDocument();
  });

  it('is all in Arabic for staff who chose it', () => {
    render(
      <LocaleProvider initialLocale="ar">
        <CollaborationsPage />
      </LocaleProvider>,
    );

    const first = within(card('@sara.style'));
    expect(first.getByText('100 – 500 ألف متابع')).toBeInTheDocument();
    expect(first.getByLabelText('حالة طلب @sara.style')).toHaveDisplayValue(
      'جديد',
    );
    const email = first
      .getByRole('link', { name: 'مراسلة بالبريد' })
      .getAttribute('href')!;
    expect(new URL(email).searchParams.get('body')).toContain(
      'بحسابك \u200e@sara.style',
    );
  });
});
