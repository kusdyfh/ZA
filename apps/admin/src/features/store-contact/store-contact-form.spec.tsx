import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type * as ZaUi from '@za/ui';
import {
  DEFAULT_STORE_CONTACT,
  normalizeStoreContact,
  type StoreContact,
} from '@za/shared';
import { StoreContactForm } from './store-contact-form';
import { useUpdateStoreContactMutation } from './api';

const showToastMock = jest.fn();

jest.mock('@za/ui', () => {
  const actual = jest.requireActual<typeof ZaUi>('@za/ui');
  return { ...actual, useToast: () => ({ showToast: showToastMock }) };
});

jest.mock('./api', () => ({ useUpdateStoreContactMutation: jest.fn() }));

const useUpdateMock = useUpdateStoreContactMutation as jest.Mock;

/** Saves like the API does: tidied, then sent back. */
function mockSave() {
  const mutateAsync = jest.fn((contact: StoreContact) =>
    Promise.resolve({
      contact: normalizeStoreContact(contact),
      updatedAt: '2026-12-19T10:00:00.000Z',
    }),
  );
  useUpdateMock.mockReturnValue({ mutateAsync, isPending: false });
  return mutateAsync;
}

const defaults = (): StoreContact => ({
  ...DEFAULT_STORE_CONTACT,
  socials: DEFAULT_STORE_CONTACT.socials.map((link) => ({ ...link })),
});

function renderForm(initial = defaults(), updatedAt: string | null = null) {
  return render(<StoreContactForm initial={initial} updatedAt={updatedAt} />);
}

const saveButton = () =>
  screen.getAllByRole('button', { name: 'Save contacts' })[0]!;

describe('StoreContactForm', () => {
  beforeEach(() => showToastMock.mockClear());

  it('shows what the store shows today until contacts are saved', () => {
    mockSave();
    renderForm();

    expect(screen.getByText(/nothing saved yet/)).toBeInTheDocument();
    expect(screen.getByLabelText('Support email')).toHaveValue('');
    expect(screen.getByLabelText('Phone number')).toHaveValue('+9647762790234');
    expect(screen.getByLabelText('WhatsApp number')).toHaveValue(
      '+9647762790234',
    );
    expect(screen.getByLabelText('Address')).toHaveValue('Baghdad, Iraq');
    expect(screen.getByLabelText('Network')).toHaveValue('instagram');
    expect(screen.getByLabelText('Link or username')).toHaveValue(
      'https://www.instagram.com/za_store0',
    );
    expect(
      screen.getByText('Opens instagram.com/za_store0'),
    ).toBeInTheDocument();
  });

  it('saves the email, numbers and accounts, tidied the way the store shows them', async () => {
    const mutateAsync = mockSave();
    const user = userEvent.setup();
    renderForm();

    await user.type(
      screen.getByLabelText('Support email'),
      'Help@ZA-Store.com',
    );
    await user.clear(screen.getByLabelText('Phone number'));
    await user.clear(screen.getByLabelText('WhatsApp number'));
    await user.type(screen.getByLabelText('Phone number'), '0770 123 4567');
    expect(screen.getByText(/Shown as \+964 770 123 4567/)).toBeInTheDocument();
    await user.click(
      screen.getByRole('button', { name: 'Use the phone number' }),
    );
    expect(screen.getByLabelText('WhatsApp number')).toHaveValue(
      '0770 123 4567',
    );

    await user.click(screen.getByRole('button', { name: 'Add an account' }));
    const rows = screen.getAllByRole('listitem');
    await user.selectOptions(
      within(rows[1]!).getByLabelText('Network'),
      'tiktok',
    );
    await user.type(
      within(rows[1]!).getByLabelText('Link or username'),
      '@za_store',
    );
    await user.click(screen.getByRole('button', { name: 'Move TikTok up' }));

    await user.click(saveButton());

    expect(mutateAsync).toHaveBeenCalledTimes(1);
    expect(mutateAsync.mock.calls[0]![0]).toEqual({
      email: 'Help@ZA-Store.com',
      phone: '0770 123 4567',
      whatsapp: '0770 123 4567',
      address: 'Baghdad, Iraq',
      socials: [
        { platform: 'tiktok', url: '@za_store' },
        { platform: 'instagram', url: 'https://www.instagram.com/za_store0' },
      ],
    });
    // The form shows what was stored.
    expect(screen.getByLabelText('Support email')).toHaveValue(
      'help@za-store.com',
    );
    expect(screen.getByLabelText('Phone number')).toHaveValue('+9647701234567');
    expect(screen.getAllByLabelText('Link or username')[0]).toHaveValue(
      'https://www.tiktok.com/@za_store',
    );
    expect(showToastMock).toHaveBeenCalledWith(
      expect.objectContaining({ tone: 'success', title: 'Contacts saved' }),
    );
  });

  it("points at what's wrong and saves nothing", async () => {
    const mutateAsync = mockSave();
    const user = userEvent.setup();
    renderForm();

    await user.type(screen.getByLabelText('Support email'), 'not-an-email');
    await user.clear(screen.getByLabelText('WhatsApp number'));
    await user.type(screen.getByLabelText('WhatsApp number'), '12');
    await user.clear(screen.getByLabelText('Link or username'));
    await user.type(
      screen.getByLabelText('Link or username'),
      'https://www.facebook.com/za',
    );
    await user.click(screen.getByRole('button', { name: 'Add an account' }));
    await user.click(saveButton());

    expect(mutateAsync).not.toHaveBeenCalled();
    expect(
      screen.getByText('That isn’t an email address.'),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/full number starting with \+/),
    ).toBeInTheDocument();
    expect(
      screen.getByText('This isn’t a link or username for Instagram.'),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        'Paste the link or write the username, or remove this account.',
      ),
    ).toBeInTheDocument();
  });

  it('removes accounts, offers each network once, and clears to nothing', async () => {
    const mutateAsync = mockSave();
    const user = userEvent.setup();
    renderForm();

    await user.click(screen.getByRole('button', { name: 'Add an account' }));
    const second = screen.getAllByRole('listitem')[1]!;
    expect(
      within(second)
        .getAllByRole('option')
        .map((option) => option.textContent),
    ).not.toContain('Instagram');

    await user.click(screen.getByRole('button', { name: 'Remove Instagram' }));
    await user.click(screen.getByRole('button', { name: /^Remove / }));
    expect(
      screen.getByText('No accounts — the store shows no social icons.'),
    ).toBeInTheDocument();
    await user.clear(screen.getByLabelText('Phone number'));
    await user.clear(screen.getByLabelText('WhatsApp number'));
    await user.clear(screen.getByLabelText('Address'));
    await user.click(saveButton());

    expect(mutateAsync.mock.calls[0]![0]).toEqual({
      email: '',
      phone: '',
      whatsapp: '',
      address: '',
      socials: [],
    });
  });

  it('runs out of networks to add once all of them are listed', async () => {
    mockSave();
    const user = userEvent.setup();
    renderForm();

    for (let added = 0; added < 7; added += 1) {
      await user.click(screen.getByRole('button', { name: 'Add an account' }));
    }
    expect(
      screen.getByRole('button', { name: 'Add an account' }),
    ).toBeDisabled();
    expect(
      screen.getByText('Every network is in the list.'),
    ).toBeInTheDocument();
  });
});
