import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import LoginPage from './page';
import { useAuth } from '@/lib/auth/auth-context';
import { ApiError } from '@/lib/api/client';

const pushMock = jest.fn();

jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: pushMock }),
}));

jest.mock('@/lib/auth/auth-context', () => ({
  useAuth: jest.fn(),
}));

const useAuthMock = useAuth as jest.Mock;

describe('LoginPage', () => {
  beforeEach(() => {
    pushMock.mockClear();
  });

  it('shows validation errors and does not submit when the form is invalid', async () => {
    const login = jest.fn();
    useAuthMock.mockReturnValue({ login });
    const user = userEvent.setup();

    render(<LoginPage />);
    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(await screen.findByText('Email is required')).toBeInTheDocument();
    expect(screen.getByText('Password is required')).toBeInTheDocument();
    expect(login).not.toHaveBeenCalled();
  });

  it('logs in and redirects to the dashboard on success', async () => {
    const login = jest.fn().mockResolvedValue({ status: 'signed-in' });
    useAuthMock.mockReturnValue({ login });
    const user = userEvent.setup();

    render(<LoginPage />);
    await user.type(screen.getByLabelText('Email'), 'manager@za-store.test');
    await user.type(screen.getByLabelText('Password'), 'correct-password');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    await waitFor(() =>
      expect(login).toHaveBeenCalledWith(
        'manager@za-store.test',
        'correct-password',
      ),
    );
    await waitFor(() => expect(pushMock).toHaveBeenCalledWith('/'));
  });

  it('shows the API error message when login fails', async () => {
    const login = jest
      .fn()
      .mockRejectedValue(
        new ApiError('INVALID_CREDENTIALS', 'Invalid email or password.', 401),
      );
    useAuthMock.mockReturnValue({ login });
    const user = userEvent.setup();

    render(<LoginPage />);
    await user.type(screen.getByLabelText('Email'), 'manager@za-store.test');
    await user.type(screen.getByLabelText('Password'), 'wrong-password');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Invalid email or password.',
    );
    expect(pushMock).not.toHaveBeenCalled();
  });

  describe('with two-step verification on', () => {
    async function passPasswordStep(completeTwoFactorLogin: jest.Mock) {
      const login = jest
        .fn()
        .mockResolvedValue({
          status: 'two-factor-required',
          challengeToken: 'challenge-1',
        });
      useAuthMock.mockReturnValue({ login, completeTwoFactorLogin });
      const user = userEvent.setup();

      render(<LoginPage />);
      await user.type(screen.getByLabelText('Email'), 'manager@za-store.test');
      await user.type(screen.getByLabelText('Password'), 'correct-password');
      await user.click(screen.getByRole('button', { name: 'Sign in' }));
      await screen.findByLabelText('Verification code');
      return user;
    }

    it('asks for the code after the password, then signs in', async () => {
      const completeTwoFactorLogin = jest.fn().mockResolvedValue(undefined);
      const user = await passPasswordStep(completeTwoFactorLogin);

      expect(pushMock).not.toHaveBeenCalled();
      await user.type(screen.getByLabelText('Verification code'), '123456');
      await user.click(screen.getByRole('button', { name: 'Verify' }));

      await waitFor(() =>
        expect(completeTwoFactorLogin).toHaveBeenCalledWith(
          'challenge-1',
          '123456',
        ),
      );
      await waitFor(() => expect(pushMock).toHaveBeenCalledWith('/'));
    });

    it('does not send a code that is not 6 digits', async () => {
      const completeTwoFactorLogin = jest.fn();
      const user = await passPasswordStep(completeTwoFactorLogin);

      await user.type(screen.getByLabelText('Verification code'), '12ab');
      await user.click(screen.getByRole('button', { name: 'Verify' }));

      expect(
        await screen.findByText('Enter the 6-digit code'),
      ).toBeInTheDocument();
      expect(completeTwoFactorLogin).not.toHaveBeenCalled();
    });

    it('goes back to the password step when the code step expired', async () => {
      const completeTwoFactorLogin = jest
        .fn()
        .mockRejectedValue(
          new ApiError('INVALID_TWO_FACTOR_CHALLENGE', 'Sign in again.', 401),
        );
      const user = await passPasswordStep(completeTwoFactorLogin);

      await user.type(screen.getByLabelText('Verification code'), '123456');
      await user.click(screen.getByRole('button', { name: 'Verify' }));

      expect(await screen.findByRole('alert')).toHaveTextContent(
        'That took too long. Sign in again.',
      );
      expect(screen.getByLabelText('Password')).toBeInTheDocument();
      expect(pushMock).not.toHaveBeenCalled();
    });
  });
});
