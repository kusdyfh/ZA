import { render, screen } from '@testing-library/react';
import { useCollaborationCountsQuery } from '@/features/collaborations/api';
import { NewCollaborationsNotice } from '@/features/collaborations/new-collaborations-notice';
import { LocaleProvider } from '@/lib/i18n';
import { Sidebar } from './sidebar';

jest.mock('next/navigation', () => ({ usePathname: () => '/' }));

jest.mock('@/features/collaborations/api', () => ({
  useCollaborationCountsQuery: jest.fn(),
}));

function mockNew(count: number | undefined) {
  (useCollaborationCountsQuery as jest.Mock).mockReturnValue({
    data:
      count === undefined
        ? undefined
        : { NEW: count, CONTACTED: 4, AGREED: 0, DECLINED: 0 },
  });
}

const renderSidebar = () =>
  render(<Sidebar isMobileOpen={false} onCloseMobile={() => undefined} />);

describe('new collaboration requests', () => {
  it('are counted beside their page in the menu', () => {
    mockNew(3);
    renderSidebar();

    expect(
      screen.getByRole('link', { name: /Collaborations\s*3 new/ }),
    ).toHaveAttribute('href', '/collaborations');
    expect(screen.getAllByText('new')).toHaveLength(1);
  });

  it.each([
    ['there are none', 0],
    ['staff may not read them', undefined],
  ])('show nothing when %s', (_when, count) => {
    mockNew(count);
    renderSidebar();
    render(<NewCollaborationsNotice />);

    expect(
      screen.getAllByRole('link', { name: /collaboration/i }),
    ).toHaveLength(1);
    expect(
      screen.getByRole('link', { name: 'Collaborations' }),
    ).toBeInTheDocument();
  });

  it('are announced on the first page, in the staff’s language', () => {
    mockNew(3);
    render(
      <LocaleProvider initialLocale="ar">
        <NewCollaborationsNotice />
      </LocaleProvider>,
    );

    expect(
      screen.getByRole('link', { name: '3 طلبات تعاون جديدة' }),
    ).toHaveAttribute('href', '/collaborations');
  });
});
