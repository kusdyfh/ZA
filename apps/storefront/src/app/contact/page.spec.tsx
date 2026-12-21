import { render, screen } from '@testing-library/react';
import type { StoreContact } from '@za/shared';
import { getStoreContact } from '@/features/cms/store-contact';
import ContactPage from './page';

jest.mock('@/features/cms/store-contact', () => ({
  getStoreContact: jest.fn(),
}));
jest.mock('@/features/cms/api', () => ({
  cmsPageQueryOptions: (slug: string) => ({
    queryKey: ['cms-page', slug],
    queryFn: () =>
      Promise.resolve({
        title: 'Contact us',
        content: 'Write to us any time.',
      }),
  }),
}));

const contact = (changes: Partial<StoreContact>): StoreContact => ({
  email: '',
  phone: '',
  whatsapp: '',
  address: '',
  socials: [],
  ...changes,
});

async function renderPage(saved: StoreContact) {
  jest.mocked(getStoreContact).mockResolvedValue(saved);
  render(await ContactPage());
}

describe('ContactPage', () => {
  it('lists every way to reach the store that is set, with the form addressed to its email', async () => {
    await renderPage(
      contact({
        email: 'help@za-store.com',
        phone: '+9647701234567',
        whatsapp: '+9647701234567',
        address: 'Baghdad, Iraq',
        socials: [
          { platform: 'snapchat', url: 'https://www.snapchat.com/add/za' },
        ],
      }),
    );

    expect(
      screen.getByRole('link', { name: 'help@za-store.com' }),
    ).toHaveAttribute('href', 'mailto:help@za-store.com');
    expect(
      screen.getByRole('link', { name: '+964 770 123 4567' }),
    ).toHaveAttribute('href', 'tel:+9647701234567');
    expect(
      screen.getByRole('link', { name: /whatsapp \+964 770 123 4567/i }),
    ).toHaveAttribute('href', 'https://wa.me/9647701234567');
    expect(screen.getByText('Baghdad, Iraq')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /snapchat @za/i })).toHaveAttribute(
      'href',
      'https://www.snapchat.com/add/za',
    );
    expect(
      screen.getByRole('button', { name: 'Send message' }),
    ).toBeInTheDocument();
  });

  it('offers WhatsApp in place of the form when there is no email', async () => {
    await renderPage(contact({ whatsapp: '+9647701234567' }));

    expect(
      screen.queryByRole('button', { name: 'Send message' }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: /chat on whatsapp/i }),
    ).toHaveAttribute(
      'href',
      `https://wa.me/9647701234567?text=${encodeURIComponent('Hello ZA Store, ')}`,
    );
  });

  it('shows no email, phone, address or form that the store has not set', async () => {
    await renderPage(contact({}));

    expect(screen.getByText('Write to us any time.')).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Send message' }),
    ).not.toBeInTheDocument();
    expect(screen.queryByText(/whatsapp/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Baghdad/)).not.toBeInTheDocument();
    expect(
      screen.queryByText(/za-store\.example|770 000 0000/),
    ).not.toBeInTheDocument();
    expect(
      document.querySelector('a[href^="mailto:"], a[href^="tel:"]'),
    ).toBeNull();
  });
});
