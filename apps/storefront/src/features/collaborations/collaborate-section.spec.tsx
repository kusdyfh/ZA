import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { DEFAULT_HOMEPAGE_TEXTS, type HomepageTexts } from '@za/shared';
import { ApiError } from '@/lib/api/client';
import { sendCollaborationRequest } from './api';
import { CollaborateSection } from './collaborate-section';

jest.mock('./api', () => ({ sendCollaborationRequest: jest.fn() }));
const send = jest.mocked(sendCollaborationRequest);

const THANKS = "Thank you! We'll be in touch soon.";

function renderSection(texts: Partial<HomepageTexts> = {}) {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <CollaborateSection texts={{ ...DEFAULT_HOMEPAGE_TEXTS, ...texts }} />
    </QueryClientProvider>,
  );
  return userEvent.setup();
}

const email = () => screen.getByLabelText('Your email');
const account = () => screen.getByLabelText('Your account');
const network = () => screen.getByLabelText('Social network');
const followers = () => screen.getByLabelText('Your followers');
const button = () => screen.getByRole('button', { name: 'Count me in' });

async function fillIn(user: ReturnType<typeof userEvent.setup>) {
  await user.type(email(), 'Sara@Example.com');
  await user.type(account(), '@Sara.Style');
  await user.selectOptions(followers(), '100K – 500K');
}

describe('CollaborateSection', () => {
  beforeEach(() => {
    send.mockReset().mockResolvedValue(undefined);
  });

  it('sends an email, an account and a range of followers, then says thank you', async () => {
    const user = renderSection();
    await fillIn(user);
    await user.click(button());

    const thanks = await screen.findByText(THANKS);
    expect(send).toHaveBeenCalledTimes(1);
    expect(send.mock.calls[0]?.[0]).toEqual({
      email: 'sara@example.com',
      platform: 'instagram',
      username: 'sara.style',
      followers: 100_000,
    });
    // Where the reply will go, and the focus on the message rather than lost.
    expect(screen.getByText('sara@example.com')).toBeInTheDocument();
    expect(thanks.parentElement).toHaveFocus();
  });

  it('says what is missing, and sends nothing until it is there', async () => {
    const user = renderSection();
    await user.click(button());

    expect(email()).toHaveAccessibleDescription('Enter a valid email address.');
    expect(account()).toHaveAccessibleDescription(
      'Enter your username, or paste a link to your account.',
    );
    expect(followers()).toHaveAccessibleDescription(
      'Choose how many followers you have.',
    );
    expect(email()).toHaveFocus();
    expect(send).not.toHaveBeenCalled();

    await user.type(email(), 's');
    expect(email()).not.toHaveAccessibleDescription();
    await user.type(email(), 'ara@example.com');
    await user.type(account(), 'sara');
    await user.click(button());
    expect(followers()).toHaveFocus();
    expect(send).not.toHaveBeenCalled();

    await user.selectOptions(followers(), 'Under 10K');
    await user.click(button());
    expect(await screen.findByText(THANKS)).toBeInTheDocument();
    expect(send.mock.calls[0]?.[0]).toMatchObject({ followers: 0 });
  });

  it('picks the network a pasted link is on', async () => {
    const user = renderSection();
    await user.click(account());
    await user.paste('https://www.tiktok.com/@sara?_t=abc');

    expect(network()).toHaveValue('tiktok');
    await user.type(email(), 'sara@example.com');
    await user.selectOptions(followers(), 'Over 1M');
    await user.click(button());

    await screen.findByText(THANKS);
    expect(send.mock.calls[0]?.[0]).toMatchObject({
      platform: 'tiktok',
      username: 'sara',
    });
  });

  it('keeps the network chosen by hand for a plain username', async () => {
    const user = renderSection();
    await user.selectOptions(network(), 'Snapchat');
    await fillIn(user);
    await user.keyboard('{Enter}');
    await user.click(button());

    await screen.findByText(THANKS);
    expect(send.mock.calls[0]?.[0]).toMatchObject({ platform: 'snapchat' });
  });

  it('keeps what was typed when it could not be sent, and sends it again', async () => {
    send.mockRejectedValueOnce(new TypeError('Failed to fetch'));
    const user = renderSection();
    await fillIn(user);
    await user.click(button());

    expect(await screen.findByRole('alert')).toHaveTextContent(
      "It wasn't sent. Check your connection and try again.",
    );
    expect(email()).toHaveValue('Sara@Example.com');

    await user.click(button());
    expect(await screen.findByText(THANKS)).toBeInTheDocument();
    expect(send).toHaveBeenCalledTimes(2);
  });

  it('says when there were too many requests', async () => {
    send.mockRejectedValue(new ApiError('RATE_LIMITED', 'Slow down.', 429));
    const user = renderSection();
    await fillIn(user);
    await user.click(button());

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Too many requests. Please try again in ten minutes.',
    );
  });

  it('shows the texts set in the admin, and follows them into Arabic', async () => {
    const user = renderSection({
      'collaborate.title': 'عندك جمهور؟ خلّينا نشتغل سوا',
      'collaborate.email': 'بريدك',
      'collaborate.account': 'حسابك',
      'collaborate.followers': 'متابعوك',
      'collaborate.button': 'أرسل',
      'collaborate.thanks': 'وصلنا طلبك!',
    });
    const section = screen.getByRole('region', {
      name: 'عندك جمهور؟ خلّينا نشتغل سوا',
    });
    expect(section).toHaveAttribute('dir', 'rtl');

    await user.click(screen.getByRole('button', { name: 'أرسل' }));
    expect(screen.getByLabelText('بريدك')).toHaveAccessibleDescription(
      'اكتب بريدًا إلكترونيًا صحيحًا.',
    );

    await user.type(screen.getByLabelText('بريدك'), 'sara@example.com');
    await user.type(screen.getByLabelText('حسابك'), 'sara');
    await user.selectOptions(screen.getByLabelText('متابعوك'), '10 – 50 ألف');
    await user.click(screen.getByRole('button', { name: 'أرسل' }));
    expect(await screen.findByText('وصلنا طلبك!')).toBeInTheDocument();
  });

  it('stays in English while only its heading is in Arabic', () => {
    renderSection({ 'collaborate.title': 'عندك جمهور؟' });

    expect(screen.getByRole('region')).toHaveAttribute('dir', 'ltr');
    expect(
      screen.getByRole('heading', { name: 'عندك جمهور؟' }),
    ).toHaveAttribute('dir', 'auto');
  });

  it('sends once, however often the button is pressed', async () => {
    let finish = () => {};
    send.mockReturnValue(
      new Promise<void>((resolve) => {
        finish = resolve;
      }),
    );
    const user = renderSection();
    await fillIn(user);
    await user.click(button());
    await waitFor(() => expect(button()).toBeDisabled());
    await user.type(account(), '{Enter}');

    expect(send).toHaveBeenCalledTimes(1);
    finish();
    expect(await screen.findByText(THANKS)).toBeInTheDocument();
  });
});
