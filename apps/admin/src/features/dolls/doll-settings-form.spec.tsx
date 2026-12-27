import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type * as ZaUi from '@za/ui';
import {
  DEFAULT_DOLL_SETTINGS,
  normalizeDollSettings,
  type Doll,
  type DollSettings,
} from '@za/shared';
import { LocaleProvider } from '@/lib/i18n';
import { DollSettingsForm } from './doll-settings-form';
import { useUpdateDollSettingsMutation } from './api';

const showToastMock = jest.fn();

jest.mock('@za/ui', () => {
  const actual = jest.requireActual<typeof ZaUi>('@za/ui');
  return { ...actual, useToast: () => ({ showToast: showToastMock }) };
});

jest.mock('./api', () => ({ useUpdateDollSettingsMutation: jest.fn() }));

function mockSave() {
  const mutateAsync = jest.fn((settings: DollSettings) =>
    Promise.resolve({
      settings: normalizeDollSettings(settings),
      updatedAt: '2026-12-27T18:00:00.000Z',
    }),
  );
  (useUpdateDollSettingsMutation as jest.Mock).mockReturnValue({
    mutateAsync,
    isPending: false,
  });
  return mutateAsync;
}

const doll = (over: Partial<Doll>): Doll => ({
  id: 'lavender',
  name: 'دمية ZA لافندر',
  slug: 'za-doll',
  color: { id: 'c1', name: 'لافندر', hex: '#b9a3d0' },
  price: 25_000,
  currency: 'IQD',
  inStock: true,
  photoUrls: ['https://cdn.test/lavender.jpg'],
  ...over,
});
const DOLLS = [
  doll({}),
  doll({
    id: 'pink',
    name: 'دمية ZA وردي',
    color: { id: 'c2', name: 'وردي', hex: '#f0a0b4' },
    inStock: false,
  }),
];

const renderForm = (dolls: Doll[] | null = DOLLS) =>
  render(
    <DollSettingsForm
      initial={DEFAULT_DOLL_SETTINGS}
      updatedAt={null}
      dolls={dolls ?? undefined}
    />,
  );

const saveButton = () =>
  screen.getAllByRole('button', { name: 'Save the dolls' })[0]!;
const discountSwitch = () =>
  screen.getByRole('switch', { name: 'Make a doll cheaper with a scrub' });
/** The printed lines of the live prescription. */
const slip = () => screen.getByText('℞').parentElement!.parentElement!;

describe('DollSettingsForm', () => {
  beforeEach(() => showToastMock.mockClear());

  it('starts with the original texts, no discount, and the prescription as customers see it', () => {
    mockSave();
    renderForm();

    expect(
      screen.getByText('Showing the original texts — nothing saved yet.'),
    ).toBeInTheDocument();
    expect(discountSwitch()).toHaveAttribute('aria-checked', 'false');
    expect(screen.queryByLabelText('Kind of discount')).not.toBeInTheDocument();
    expect(
      screen.queryByText('You have unsaved changes.'),
    ).not.toBeInTheDocument();
    expect(slip()).toHaveTextContent(
      /راجيتة.*الاسم.*دمية ZA لافندر.*حضن بعد كل دوام.*25,000 د\.ع.*ضيفيها للسلة/,
    );
    expect(slip()).not.toHaveTextContent('ويّا أي سكراب');
  });

  it('sets the discount, showing what each price becomes', async () => {
    const mutateAsync = mockSave();
    const user = userEvent.setup();
    renderForm([...DOLLS, doll({ id: 'grey', price: 40_000 })]);

    await user.click(discountSwitch());
    await user.selectOptions(
      screen.getByLabelText('Kind of discount'),
      'A percentage off her price',
    );
    await user.type(screen.getByLabelText('Percentage off (%)'), '١٥');

    const rows = within(screen.getByRole('table')).getAllByRole('row');
    expect(rows.map((row) => row.textContent)).toEqual([
      'Her price aloneWith a scrub',
      'IQD 25000IQD 21250',
      'IQD 40000IQD 34000',
    ]);
    expect(slip()).toHaveTextContent('ويّا أي سكراب 21,250 د.ع');

    await user.click(saveButton());
    expect(mutateAsync).toHaveBeenCalledWith(
      expect.objectContaining({
        discount: { enabled: true, kind: 'percent', value: 15 },
      }),
    );
    expect(showToastMock).toHaveBeenCalledWith(
      expect.objectContaining({ tone: 'success' }),
    );
    expect(
      screen.queryByText('You have unsaved changes.'),
    ).not.toBeInTheDocument();
  });

  it("doesn't save a discount without its number, or with one that makes no sense", async () => {
    const mutateAsync = mockSave();
    const user = userEvent.setup();
    renderForm();

    await user.click(discountSwitch());
    const amount = screen.getByLabelText('Amount off (dinars)');
    expect(amount).toBeValid();
    await user.click(saveButton());
    expect(screen.getByText('Write a whole number above zero.')).toBeVisible();

    await user.type(amount, '5,000');
    expect(
      screen.queryByText('Write a whole number above zero.'),
    ).not.toBeInTheDocument();
    // 5,000 dinars isn't 5,000 percent: the number starts again.
    await user.selectOptions(
      screen.getByLabelText('Kind of discount'),
      'percent',
    );
    const percent = screen.getByLabelText('Percentage off (%)');
    expect(percent).toHaveValue('');
    await user.type(percent, '150');
    expect(
      screen.getByText('Write a whole number from 1 to 100.'),
    ).toBeVisible();
    await user.click(saveButton());

    expect(mutateAsync).not.toHaveBeenCalled();
    expect(showToastMock).toHaveBeenLastCalledWith(
      expect.objectContaining({ tone: 'danger' }),
    );
  });

  it('says when a price of its own is a gift, or no discount at all', async () => {
    mockSave();
    const user = userEvent.setup();
    renderForm();

    await user.click(discountSwitch());
    await user.selectOptions(
      screen.getByLabelText('Kind of discount'),
      'price',
    );
    const price = screen.getByLabelText('Her price with a scrub (dinars)');
    await user.type(price, '30000');
    expect(screen.getByText(/isn’t lower than her price/)).toBeVisible();
    await user.clear(price);
    await user.type(price, '0');
    expect(screen.getByRole('cell', { name: 'a gift' })).toBeVisible();
  });

  it('writes the prescription: shared words, and words of one doll’s own', async () => {
    const mutateAsync = mockSave();
    const user = userEvent.setup();
    renderForm();

    const title = screen.getByLabelText('Title of the paper');
    await user.clear(title);
    expect(
      screen.getByText('Empty — the store will show the original: راجيتة'),
    ).toBeVisible();
    await user.type(title, 'وصفة ZA');
    await user.clear(screen.getByLabelText('The duration'));
    expect(slip()).toHaveTextContent('وصفة ZA');
    expect(slip()).not.toHaveTextContent('المدة');

    const pink = screen.getByRole('region', { name: /دمية ZA وردي/ });
    expect(within(pink).getByText('Sold out')).toBeVisible();
    const dose = within(pink).getByLabelText('Her dose');
    expect(dose).toHaveAttribute('placeholder', 'حضن بعد كل دوام');
    // Its hint is Arabic on an English page.
    expect(dose).toHaveAttribute('dir', 'rtl');
    await user.type(within(pink).getByLabelText('Her name'), 'توتة');
    await user.type(dose, 'حضنين');
    // The preview follows the doll being written about.
    expect(slip()).toHaveTextContent(/توتة.*حضنين.*نفدت/);
    expect(
      screen.getByRole('option', { name: 'توتة', selected: true }),
    ).toBeInTheDocument();

    await user.click(saveButton());
    const [sent] = mutateAsync.mock.calls[0]!;
    expect(sent.texts).toMatchObject({ slipTitle: 'وصفة ZA', duration: '' });
    expect(sent.dolls).toEqual({
      pink: { name: 'توتة', dose: 'حضنين', duration: '', note: '' },
    });
  });

  it('marks a doll the store leaves out, for want of a photo', () => {
    mockSave();
    renderForm([doll({}), doll({ id: 'grey', photoUrls: [] })]);
    const [shown, leftOut] = screen.getAllByRole('region');
    const mark = 'Not in the store until she has a photo';
    expect(within(shown!).queryByText(mark)).not.toBeInTheDocument();
    expect(within(leftOut!).getByText(mark)).toBeVisible();
  });

  it('knows a change taken back from a change', async () => {
    mockSave();
    const user = userEvent.setup();
    renderForm();
    const [name] = screen.getAllByLabelText('Her name');

    await user.type(name!, 'ن');
    expect(screen.getByText('You have unsaved changes.')).toBeVisible();
    await user.clear(name!);
    expect(
      screen.queryByText('You have unsaved changes.'),
    ).not.toBeInTheDocument();

    await user.click(
      screen.getByRole('switch', { name: 'Show the cabinet on the homepage' }),
    );
    expect(
      screen.getByText('The homepage goes on without the cabinet.'),
    ).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Discard changes' }));
    expect(
      screen.getByRole('switch', { name: 'Show the cabinet on the homepage' }),
    ).toHaveAttribute('aria-checked', 'true');
  });

  it('works before there is a doll, and says how to get one', async () => {
    mockSave();
    const user = userEvent.setup();
    renderForm([]);

    expect(
      screen.getByRole('link', { name: 'Open the products' }),
    ).toHaveAttribute('href', '/products');
    expect(screen.queryByText('Each doll’s own words')).not.toBeInTheDocument();
    expect(slip()).toHaveTextContent('ZA Doll');
    await user.click(discountSwitch());
    await user.type(screen.getByLabelText('Amount off (dinars)'), '5000');
    expect(
      screen.getByRole('columnheader', {
        name: 'Her price alone (an example)',
      }),
    ).toBeVisible();
    expect(screen.getByRole('cell', { name: 'IQD 20000' })).toBeVisible();
  });

  it("doesn't take dolls it couldn't load for none", () => {
    mockSave();
    renderForm(null);
    expect(
      screen.getByText(
        "Couldn't load the dolls, so their own words aren't shown.",
      ),
    ).toBeVisible();
    expect(
      screen.queryByRole('link', { name: 'Open the products' }),
    ).not.toBeInTheDocument();
  });

  it('is in Arabic for staff who read Arabic', () => {
    mockSave();
    render(
      <LocaleProvider initialLocale="ar">
        <DollSettingsForm
          initial={{
            ...DEFAULT_DOLL_SETTINGS,
            discount: { enabled: true, kind: 'amount', value: 5_000 },
          }}
          updatedAt={null}
          dolls={DOLLS}
        />
      </LocaleProvider>,
    );
    expect(
      screen.getByRole('switch', { name: 'تخفيض سعر الدمية مع السكراب' }),
    ).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByLabelText('المبلغ المخصوم (بالدينار)')).toHaveValue(
      '5000',
    );
    expect(screen.getByRole('table')).toHaveTextContent(/سعرها وحدها.*20,000/);
  });
});
