import { render, screen } from '@testing-library/react';
import type { StoreContact } from '@za/shared';
import { StoreContactProvider } from '@/features/cms/store-contact-context';
import { OrderHelp } from './order-help';

const contact = (changes: Partial<StoreContact>): StoreContact => ({
  email: '',
  phone: '',
  whatsapp: '',
  address: '',
  socials: [],
  ...changes,
});

describe('OrderHelp', () => {
  it("opens a WhatsApp chat with the store, the order's number already in the message", () => {
    render(
      <StoreContactProvider contact={contact({ whatsapp: '+9647701234567' })}>
        <OrderHelp orderNumber="ORD-20261219-ABCD1234" />
      </StoreContactProvider>,
    );

    const chat = screen.getByRole('link', { name: /chat on whatsapp/i });
    expect(chat).toHaveAttribute(
      'href',
      `https://wa.me/9647701234567?text=${encodeURIComponent(
        'Hello ZA Store, I have a question about my order #ORD-20261219-ABCD1234.',
      )}`,
    );
    expect(chat).toHaveAttribute('target', '_blank');
    expect(chat).toHaveAttribute('rel', 'noopener noreferrer');
    expect(
      screen.getByRole('link', { name: 'Other ways to reach us' }),
    ).toHaveAttribute('href', '/contact');
  });

  it('without a WhatsApp number, shows no trace of it and points to the contact page', () => {
    render(
      <StoreContactProvider contact={contact({ email: 'help@za-store.com' })}>
        <OrderHelp orderNumber="ORD-1" />
      </StoreContactProvider>,
    );

    expect(screen.queryByText(/whatsapp/i)).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Contact us' })).toHaveAttribute(
      'href',
      '/contact',
    );
    expect(screen.getByText(/mention order #ORD-1/)).toBeInTheDocument();
  });
});
