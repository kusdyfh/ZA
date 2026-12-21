import { render, screen, within } from '@testing-library/react';
import type { StoreContact } from '@za/shared';
import { SiteFooter } from './site-footer';

const contact = (changes: Partial<StoreContact>): StoreContact => ({
  email: '',
  phone: '',
  whatsapp: '',
  address: '',
  socials: [],
  ...changes,
});

describe('SiteFooter', () => {
  it("shows the store's email, phone, WhatsApp, address and social accounts", () => {
    render(
      <SiteFooter
        contact={contact({
          email: 'help@za-store.com',
          phone: '+9647701234567',
          whatsapp: '+9647801234567',
          address: 'بغداد، العراق',
          socials: [
            {
              platform: 'instagram',
              url: 'https://www.instagram.com/za_store0',
            },
            { platform: 'tiktok', url: 'https://www.tiktok.com/@za_store' },
          ],
        })}
      />,
    );

    expect(
      screen.getByRole('link', { name: 'help@za-store.com' }),
    ).toHaveAttribute('href', 'mailto:help@za-store.com');
    expect(
      screen.getByRole('link', { name: '+964 770 123 4567' }),
    ).toHaveAttribute('href', 'tel:+9647701234567');
    expect(screen.getByRole('link', { name: /whatsapp/i })).toHaveAttribute(
      'href',
      'https://wa.me/9647801234567',
    );
    expect(screen.getByText('بغداد، العراق')).toHaveAttribute('dir', 'auto');

    const socials = within(
      screen.getByRole('list', { name: 'ZA Store on social media' }),
    ).getAllByRole('link');
    expect(socials.map((link) => link.getAttribute('aria-label'))).toEqual([
      'ZA Store on Instagram, @za_store0 (opens in a new tab)',
      'ZA Store on TikTok, @za_store (opens in a new tab)',
    ]);
    expect(socials[1]).toHaveAttribute(
      'href',
      'https://www.tiktok.com/@za_store',
    );
  });

  it('leaves no trace of anything the store has not set', () => {
    render(<SiteFooter contact={contact({})} />);

    expect(screen.queryByText(/@/)).not.toBeInTheDocument();
    expect(
      screen.queryByRole('link', { name: /whatsapp/i }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('list', { name: 'ZA Store on social media' }),
    ).not.toBeInTheDocument();
    expect(
      document.querySelector('a[href^="mailto:"], a[href^="tel:"]'),
    ).toBeNull();
    // The store's own links stay.
    expect(
      screen.getByRole('link', { name: 'Track your order' }),
    ).toBeInTheDocument();
  });
});
