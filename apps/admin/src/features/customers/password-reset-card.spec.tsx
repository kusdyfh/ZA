import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { PasswordResetCard, resetPasswordUrl } from './password-reset-card';
import { useCreatePasswordResetLinkMutation } from './api';
import type { Customer } from './types';

jest.mock('./api', () => ({ useCreatePasswordResetLinkMutation: jest.fn() }));

const useCreateMock = useCreatePasswordResetLinkMutation as jest.Mock;
const TOKEN = 'Abc_123-xyz_456-Abc_123-xyz_456-Abc_123-xyz';

const customer = (phone: string | null = '+9647701234567'): Customer => ({
  id: 'customer-1',
  email: 'sara@example.com',
  firstName: 'Sara',
  lastName: 'Ali',
  phone,
  marketingOptIn: false,
  cartToken: 'cart-1',
  createdAt: '2026-12-01T10:00:00.000Z',
  updatedAt: '2026-12-01T10:00:00.000Z',
});

describe('PasswordResetCard', () => {
  it('creates a link, then sends it on WhatsApp to the number on the account only', async () => {
    const mutate = jest.fn();
    useCreateMock.mockReturnValue({ mutate, isPending: false, isError: false });
    const user = userEvent.setup();
    const { rerender } = render(<PasswordResetCard customer={customer()} />);

    expect(screen.queryByRole('link')).not.toBeInTheDocument();
    await user.click(
      screen.getByRole('button', { name: 'Create a reset link' }),
    );
    expect(mutate).toHaveBeenCalledTimes(1);

    useCreateMock.mockReturnValue({
      mutate,
      isPending: false,
      isError: false,
      data: {
        token: TOKEN,
        expiresAt: '2026-12-19T12:30:00.000Z',
        phone: '+9647701234567',
      },
    });
    rerender(<PasswordResetCard customer={customer()} />);

    const send = screen.getByRole('link', { name: /send on whatsapp to/i });
    const href = new URL(send.getAttribute('href')!);
    expect(href.origin + href.pathname).toBe('https://wa.me/9647701234567');
    const message = href.searchParams.get('text')!;
    expect(message).toContain('Hello Sara,');
    expect(message).toContain(resetPasswordUrl(TOKEN));
    expect(resetPasswordUrl(TOKEN)).toMatch(/\/reset-password#token=/);
    expect(send).toHaveAttribute('target', '_blank');
    expect(screen.getByText(/It works once, until/)).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Create a new link' }),
    ).toBeInTheDocument();
    // The secret is only ever in the WhatsApp message, never shown as text.
    expect(document.body.textContent).not.toContain(TOKEN);
  });

  it('explains why an account without a phone number gets no link', () => {
    useCreateMock.mockReturnValue({
      mutate: jest.fn(),
      isPending: false,
      isError: false,
    });
    render(<PasswordResetCard customer={customer(null)} />);

    expect(screen.getByText(/has no phone number/)).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Create a reset link' }),
    ).not.toBeInTheDocument();
  });
});
