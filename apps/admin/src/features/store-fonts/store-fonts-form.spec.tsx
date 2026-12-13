import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type * as ZaUi from '@za/ui';
import {
  ARABIC_FONT_CHOICES,
  DEFAULT_STORE_FONTS,
  type StoreFonts,
} from '@za/shared';
import { StoreFontsForm } from './store-fonts-form';
import { useUpdateStoreFontsMutation } from './api';

const showToastMock = jest.fn();

jest.mock('@za/ui', () => {
  const actual = jest.requireActual<typeof ZaUi>('@za/ui');
  return { ...actual, useToast: () => ({ showToast: showToastMock }) };
});

jest.mock('./api', () => ({ useUpdateStoreFontsMutation: jest.fn() }));

const useUpdateMock = useUpdateStoreFontsMutation as jest.Mock;

function mockSave(
  result: (fonts: StoreFonts) => Promise<unknown> = (fonts) =>
    Promise.resolve({ fonts, updatedAt: '2026-12-13T12:00:00.000Z' }),
) {
  const mutateAsync = jest.fn(result);
  useUpdateMock.mockReturnValue({ mutateAsync, isPending: false });
  return mutateAsync;
}

function renderForm(
  initial: StoreFonts = { ...DEFAULT_STORE_FONTS },
  updatedAt: string | null = null,
) {
  return render(<StoreFontsForm initial={initial} updatedAt={updatedAt} />);
}

const panel = () => screen.getByRole('tabpanel');
const previewOf = (role: 'display' | 'body' | 'script') =>
  document.querySelector(`[data-preview="${role}"]`);
const unsavedBar = () => screen.queryByText('You have unsaved changes.');

describe('StoreFontsForm', () => {
  beforeEach(() => showToastMock.mockClear());

  it('previews the store and lists the heading fonts, the recommended one chosen', () => {
    mockSave();
    renderForm();

    expect(
      screen.getByText('Using the recommended fonts — nothing saved yet.'),
    ).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Headings' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    expect(within(panel()).getAllByRole('radio')).toHaveLength(
      ARABIC_FONT_CHOICES.display.length,
    );
    const messiri = within(panel()).getByRole('radio', { name: 'El Messiri' });
    expect(messiri).toBeChecked();
    expect(messiri).toHaveAccessibleDescription(
      "Elegant and soft, with a calligrapher's touch. The closest match to ZA's headings.",
    );
    expect(
      within(messiri.closest('label')!).getByText('Recommended'),
    ).toBeInTheDocument();
    expect(previewOf('display')).toHaveAttribute('data-font', 'el-messiri');
    expect(previewOf('display')).toHaveTextContent('قطع ناعمة، لمناوبة هادئة');
    expect(unsavedBar()).not.toBeInTheDocument();
  });

  it('previews a font as soon as it is picked, and goes back to the recommended one', async () => {
    mockSave();
    const user = userEvent.setup();
    renderForm();

    await user.click(within(panel()).getByRole('radio', { name: 'Amiri' }));

    expect(within(panel()).getByRole('radio', { name: 'Amiri' })).toBeChecked();
    expect(previewOf('display')).toHaveAttribute('data-font', 'amiri');
    expect(unsavedBar()).toBeInTheDocument();

    await user.click(
      screen.getByRole('button', { name: 'Use the recommended font' }),
    );

    expect(
      within(panel()).getByRole('radio', { name: 'El Messiri' }),
    ).toBeChecked();
    expect(showToastMock).toHaveBeenCalledWith(
      expect.objectContaining({ tone: 'info' }),
    );
    expect(unsavedBar()).not.toBeInTheDocument();
  });

  it('offers each use its own fonts and saves the whole choice at once', async () => {
    const mutateAsync = mockSave();
    const user = userEvent.setup();
    renderForm();

    await user.click(screen.getByRole('tab', { name: 'Text and buttons' }));
    expect(within(panel()).getByRole('radio', { name: 'Rubik' })).toBeChecked();
    expect(
      within(panel()).queryByRole('radio', { name: 'El Messiri' }),
    ).not.toBeInTheDocument();
    await user.click(within(panel()).getByRole('radio', { name: 'Tajawal' }));

    await user.click(screen.getByRole('tab', { name: 'Handwritten touches' }));
    expect(within(panel()).getAllByRole('radio')).toHaveLength(
      ARABIC_FONT_CHOICES.script.length,
    );
    await user.click(within(panel()).getByRole('radio', { name: 'Ruwudu' }));
    expect(previewOf('script')).toHaveAttribute('data-font', 'ruwudu');

    await user.click(screen.getAllByRole('button', { name: 'Save fonts' })[0]!);

    expect(mutateAsync).toHaveBeenCalledWith({
      display: 'el-messiri',
      body: 'tajawal',
      script: 'ruwudu',
    });
    expect(showToastMock).toHaveBeenCalledWith(
      expect.objectContaining({ tone: 'success', title: 'Store fonts saved' }),
    );
    expect(unsavedBar()).not.toBeInTheDocument();
    expect(screen.getByText(/^Last saved /)).toBeInTheDocument();
  });

  it('shows your own text in every font on the list', async () => {
    mockSave();
    const user = userEvent.setup();
    renderForm();

    await user.type(
      screen.getByLabelText('Try your own text'),
      'أهلًا بكِ في ZA',
    );

    expect(within(panel()).getAllByText('أهلًا بكِ في ZA')).toHaveLength(
      ARABIC_FONT_CHOICES.display.length,
    );
    expect(previewOf('display')).toHaveTextContent('أهلًا بكِ في ZA');
  });

  it('keeps the choice and explains when saving fails', async () => {
    mockSave(() => Promise.reject(new Error('offline')));
    const user = userEvent.setup();
    renderForm(
      { ...DEFAULT_STORE_FONTS, display: 'reem-kufi' },
      '2026-12-12T09:00:00.000Z',
    );

    expect(screen.getByText(/^Last saved /)).toBeInTheDocument();
    await user.click(within(panel()).getByRole('radio', { name: 'Lemonada' }));
    await user.click(screen.getAllByRole('button', { name: 'Save fonts' })[0]!);

    expect(showToastMock).toHaveBeenCalledWith(
      expect.objectContaining({
        tone: 'danger',
        title: "Couldn't save the fonts",
      }),
    );
    expect(
      within(panel()).getByRole('radio', { name: 'Lemonada' }),
    ).toBeChecked();
    expect(unsavedBar()).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Discard changes' }));
    expect(
      within(panel()).getByRole('radio', { name: 'Reem Kufi' }),
    ).toBeChecked();
    expect(unsavedBar()).not.toBeInTheDocument();
  });
});
