import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { StoreContact } from '@za/shared';
import { StoreContactProvider } from '@/features/cms/store-contact-context';
import { ForgotPassword } from './forgot-password';

const contact = (changes: Partial<StoreContact>): StoreContact => ({
  email: '',
  phone: '',
  whatsapp: '',
  address: '',
  socials: [],
  ...changes,
});

describe('ForgotPassword', () => {
  it('asks the store on WhatsApp, with the account email in the message', async () => {
    const user = userEvent.setup();
    render(
      <StoreContactProvider contact={contact({ whatsapp: '+9647701234567' })}>
        <ForgotPassword />
      </StoreContactProvider>,
    );

    const chat = screen.getByRole('link', { name: /ask on whatsapp/i });
    expect(chat).toHaveAttribute(
      'href',
      `https://wa.me/9647701234567?text=${encodeURIComponent('Hello ZA Store, I forgot my password.')}`,
    );

    await user.type(
      screen.getByLabelText('Your account email (optional)'),
      'sara@example.com',
    );
    expect(chat).toHaveAttribute(
      'href',
      `https://wa.me/9647701234567?text=${encodeURIComponent(
        'Hello ZA Store, I forgot my password. My account email is sara@example.com.',
      )}`,
    );
    expect(screen.getByRole('link', { name: 'Sign in' })).toHaveAttribute(
      'href',
      '/login',
    );
  });

  it('without a WhatsApp number, points to the contact page instead', () => {
    render(
      <StoreContactProvider contact={contact({ email: 'help@za-store.com' })}>
        <ForgotPassword />
      </StoreContactProvider>,
    );

    expect(
      screen.queryByRole('link', { name: /whatsapp/i }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'contact us' })).toHaveAttribute(
      'href',
      '/contact',
    );
  });
});
