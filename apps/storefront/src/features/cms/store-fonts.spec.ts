/** @jest-environment node */
import { DEFAULT_STORE_FONTS } from '@za/shared';
import type * as ApiClient from '@/lib/api/client';
import { apiFetch } from '@/lib/api/client';
import { getStoreFonts } from './store-fonts';

jest.mock('@/lib/api/client', () => ({
  ...jest.requireActual<typeof ApiClient>('@/lib/api/client'),
  apiFetch: jest.fn(),
}));

const apiFetchMock = apiFetch as jest.Mock;

describe('getStoreFonts', () => {
  beforeEach(() => apiFetchMock.mockReset());

  it('reads the saved fonts, kept for a minute so static pages stay static', async () => {
    apiFetchMock.mockResolvedValue({
      fonts: { display: 'amiri', body: 'tajawal', script: 'ruwudu' },
    });

    await expect(getStoreFonts()).resolves.toEqual({
      display: 'amiri',
      body: 'tajawal',
      script: 'ruwudu',
    });
    expect(apiFetchMock).toHaveBeenCalledTimes(1);
    const [path, options] = apiFetchMock.mock.calls[0] as [
      string,
      RequestInit & { auth?: boolean; next?: { revalidate?: number } },
    ];
    expect(path).toBe('/storefront/cms/store-fonts');
    expect(options).toMatchObject({
      auth: false,
      cache: 'force-cache',
      next: { revalidate: 60 },
    });
    // It gives up after a few seconds rather than holding the page.
    expect(options.signal).toBeInstanceOf(AbortSignal);
  });

  it('uses the recommended font for anything missing or unknown', async () => {
    apiFetchMock.mockResolvedValue({
      fonts: { display: 'reem-kufi', body: 'reem-kufi' },
    });

    await expect(getStoreFonts()).resolves.toEqual({
      display: 'reem-kufi',
      body: DEFAULT_STORE_FONTS.body,
      script: DEFAULT_STORE_FONTS.script,
    });
  });

  it('falls back to the recommended fonts when the API fails', async () => {
    apiFetchMock.mockRejectedValue(new Error('offline'));

    await expect(getStoreFonts()).resolves.toEqual(DEFAULT_STORE_FONTS);
  });
});
