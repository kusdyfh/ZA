import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { DEFAULT_HOMEPAGE_TEXTS } from '@za/shared';
import { apiFetch } from '@/lib/api/client';
import CollaboratePage from './page';

jest.mock('@/lib/api/client', () => ({
  ...jest.requireActual<object>('@/lib/api/client'),
  apiFetch: jest.fn(),
}));

async function renderPage() {
  const page = await CollaboratePage();
  render(
    <QueryClientProvider client={new QueryClient()}>
      {page}
    </QueryClientProvider>,
  );
}

describe('CollaboratePage', () => {
  it('shows the homepage’s invitation, with the texts set in the admin', async () => {
    jest.mocked(apiFetch).mockResolvedValue({
      texts: { 'collaborate.title': 'عندك جمهور؟' },
    });
    await renderPage();

    expect(
      screen.getByRole('heading', { level: 1, name: 'عندك جمهور؟' }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText('Your email')).toBeInTheDocument();
  });

  it('still opens, with the original texts, when they can’t be read', async () => {
    jest.mocked(apiFetch).mockRejectedValue(new Error('offline'));
    await renderPage();

    expect(
      screen.getByRole('heading', {
        name: DEFAULT_HOMEPAGE_TEXTS['collaborate.title'],
      }),
    ).toBeInTheDocument();
  });
});
