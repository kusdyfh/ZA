import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type * as ApiClient from '@/lib/api/client';
import { ApiError, apiFetch } from '@/lib/api/client';
import { readResetToken, ResetPasswordForm } from './reset-password-form';

jest.mock('@/lib/api/client', () => {
  const actual = jest.requireActual<typeof ApiClient>('@/lib/api/client');
  return { ...actual, apiFetch: jest.fn() };
});

const apiFetchMock = apiFetch as jest.Mock;
const TOKEN = 'Abc_123-xyz_456-Abc_123-xyz_456-Abc_123-xyz';

function openWith(hash: string) {
  window.history.replaceState(null, '', `/reset-password${hash}`);
  return render(<ResetPasswordForm />);
}

describe('ResetPasswordForm', () => {
  beforeEach(() => apiFetchMock.mockReset());

  it('reads the link from the #fragment and takes it out of the address bar', async () => {
    openWith(`#token=${TOKEN}`);

    expect(await screen.findByLabelText('New password')).toBeInTheDocument();
    expect(window.location.hash).toBe('');
    expect(window.location.pathname).toBe('/reset-password');
  });

  it('saves the new password and offers to sign in', async () => {
    apiFetchMock.mockResolvedValue(undefined);
    const user = userEvent.setup();
    openWith(`#token=${TOKEN}`);

    await user.type(
      await screen.findByLabelText('New password'),
      'a-brand-new-password',
    );
    await user.type(
      screen.getByLabelText('Type it again'),
      'a-brand-new-password',
    );
    await user.click(screen.getByRole('button', { name: 'Save new password' }));

    expect(apiFetchMock).toHaveBeenCalledWith(
      '/customers/auth/reset-password',
      {
        method: 'POST',
        auth: false,
        body: { token: TOKEN, newPassword: 'a-brand-new-password' },
      },
    );
    expect(
      await screen.findByRole('heading', { name: 'Password changed' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Sign in' })).toHaveAttribute(
      'href',
      '/login',
    );
  });

  it('catches passwords that don’t match before sending anything', async () => {
    const user = userEvent.setup();
    openWith(`#token=${TOKEN}`);

    await user.type(
      await screen.findByLabelText('New password'),
      'a-brand-new-password',
    );
    await user.type(
      screen.getByLabelText('Type it again'),
      'something-else-entirely',
    );
    await user.click(screen.getByRole('button', { name: 'Save new password' }));

    expect(
      await screen.findByText('The passwords don’t match'),
    ).toBeInTheDocument();
    expect(apiFetchMock).not.toHaveBeenCalled();
  });

  it('explains an expired or used link and how to get a new one', async () => {
    apiFetchMock.mockRejectedValue(
      new ApiError('PASSWORD_RESET_LINK_INVALID', 'Expired.', 400),
    );
    const user = userEvent.setup();
    openWith(`#token=${TOKEN}`);

    await user.type(
      await screen.findByLabelText('New password'),
      'a-brand-new-password',
    );
    await user.type(
      screen.getByLabelText('Type it again'),
      'a-brand-new-password',
    );
    await user.click(screen.getByRole('button', { name: 'Save new password' }));

    expect(
      await screen.findByText('This link has expired or was already used.'),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Ask for a new link' }),
    ).toHaveAttribute('href', '/forgot-password');
  });

  it('says so when the link is missing its secret', async () => {
    openWith('');

    expect(
      await screen.findByText(/This link is incomplete/),
    ).toBeInTheDocument();
  });

  it('accepts only a well-formed secret', () => {
    expect(readResetToken(`#token=${TOKEN}`)).toBe(TOKEN);
    expect(readResetToken('#token=short')).toBeNull();
    expect(
      readResetToken('#token=<script>alert(1)</script>xxxxxxxxxxxxxx'),
    ).toBeNull();
    expect(readResetToken('')).toBeNull();
  });
});
