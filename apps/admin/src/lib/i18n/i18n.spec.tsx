import { fireEvent, render, screen } from '@testing-library/react';
import { z } from 'zod';
import { Pagination } from '@za/ui';
import { ApiError } from '@/lib/api/client';
import { Stepper, type StepInfo } from '@/features/products/builder/stepper';
import { checkVariants } from '@/features/products/builder/validation';
import { productMessages } from '@/features/products/messages';
import {
  arabicPlural,
  commonMessages,
  createFormatters,
  describeApiError,
  labelFor,
  LocaleProvider,
  useLocale,
  useMessages,
} from '@/lib/i18n';
import { ARABIC_UI_STRINGS } from '@/lib/i18n/ui-strings';

const steps: StepInfo[] = [
  {
    key: 'details',
    label: 'Details',
    hint: '',
    state: 'complete',
    isDirty: false,
  },
  {
    key: 'variants',
    label: 'Variants',
    hint: '',
    state: 'todo',
    isDirty: false,
  },
];

function clearLocaleCookie() {
  document.cookie = 'za-admin-locale=; path=/; max-age=0';
}

afterEach(() => {
  // The provider sets zod's global error map; leave it as the next test expects.
  z.setErrorMap(z.defaultErrorMap);
  clearLocaleCookie();
  document.documentElement.removeAttribute('dir');
  document.documentElement.removeAttribute('lang');
});

describe('dashboard language', () => {
  it('shows the Arabic copy, including the shared components, under an Arabic provider', () => {
    render(
      <LocaleProvider initialLocale="ar">
        <Stepper steps={steps} current="details" onSelect={jest.fn()} />
        <Pagination
          page={1}
          totalPages={3}
          limit={20}
          onPageChange={jest.fn()}
          onLimitChange={jest.fn()}
        />
      </LocaleProvider>,
    );

    expect(
      screen.getByRole('navigation', { name: 'خطوات إعداد المنتج' }),
    ).toBeInTheDocument();
    expect(screen.getByText('اكتملت 1 من 2 خطوات')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: ARABIC_UI_STRINGS.nextPage }),
    ).toBeInTheDocument();
  });

  it('keeps the English copy when no provider is mounted', () => {
    render(<Stepper steps={steps} current="details" onSelect={jest.fn()} />);

    expect(
      screen.getByRole('navigation', { name: 'Product setup steps' }),
    ).toBeInTheDocument();
    expect(screen.getByText('1 of 2 steps complete')).toBeInTheDocument();
  });

  it('remembers the chosen language in a cookie and flips the page direction', () => {
    function Switcher() {
      const { locale, setLocale } = useLocale();
      const common = useMessages(commonMessages);
      return (
        <button
          type="button"
          onClick={() => setLocale(locale === 'ar' ? 'en' : 'ar')}
        >
          {common.actions.save}
        </button>
      );
    }
    render(
      <LocaleProvider initialLocale="ar">
        <Switcher />
      </LocaleProvider>,
    );
    const button = screen.getByRole('button');
    expect(button).toHaveTextContent(commonMessages.ar.actions.save);

    fireEvent.click(button);
    expect(button).toHaveTextContent('Save');
    expect(document.cookie).toContain('za-admin-locale=en');
    expect(document.documentElement).toHaveAttribute('dir', 'ltr');
    expect(document.documentElement).toHaveAttribute('lang', 'en');

    fireEvent.click(button);
    expect(button).toHaveTextContent(commonMessages.ar.actions.save);
    expect(document.cookie).toContain('za-admin-locale=ar');
    expect(document.documentElement).toHaveAttribute('dir', 'rtl');
  });

  it('gives form rules without their own message an Arabic one', () => {
    render(<LocaleProvider initialLocale="ar">{null}</LocaleProvider>);

    const result = z
      .object({ email: z.string().email(), count: z.number() })
      .safeParse({ email: 'nope' });
    expect(result.success).toBe(false);
    const messages = result.success
      ? []
      : result.error.issues.map((issue) => issue.message);
    expect(messages).toEqual([
      'أدخل بريدًا إلكترونيًا صحيحًا',
      'هذا الحقل مطلوب',
    ]);
  });

  it('checks a product in the chosen language, and in English by default', () => {
    expect(
      checkVariants([], { messages: productMessages.ar.validation }).formErrors,
    ).toEqual([productMessages.ar.validation.atLeastOneVariant]);
    expect(checkVariants([]).formErrors[0]).toMatch(
      /^Add at least one variant/,
    );
  });
});

describe('describeApiError', () => {
  const known = new ApiError(
    'INVALID_CREDENTIALS',
    'Invalid email or password',
    401,
  );
  const unknown = new ApiError(
    'SOMETHING_NEW',
    'A brand-new server message',
    400,
  );

  it('explains a known error code in Arabic', () => {
    expect(describeApiError(known, 'ar')).toBe(
      'البريد الإلكتروني أو كلمة المرور غير صحيحة.',
    );
  });

  it("falls back to the server's own message for a code it doesn't know", () => {
    expect(describeApiError(unknown, 'ar')).toBe('A brand-new server message');
  });

  it("keeps the server's message in English", () => {
    expect(describeApiError(known, 'en')).toBe('Invalid email or password');
  });

  it('has a general message for anything that is not an API error', () => {
    expect(describeApiError(new Error('boom'), 'en')).toBe(
      'Something went wrong.',
    );
    expect(describeApiError(new Error('boom'), 'ar')).toMatch(/حدث خطأ/);
  });
});

describe('Arabic helpers', () => {
  const forms = {
    zero: 'لا شيء',
    one: 'واحد',
    two: 'اثنان',
    few: '{count} قليل',
    many: '{count} كثير',
    other: '{count} آخر',
  };

  it('picks the right Arabic plural form', () => {
    expect(
      [0, 1, 2, 5, 11, 100].map((count) => arabicPlural(count, forms)),
    ).toEqual(['لا شيء', 'واحد', 'اثنان', '5 قليل', '11 كثير', '100 آخر']);
  });

  it('labels codes in Arabic and shows unknown codes as they are', () => {
    expect(labelFor(commonMessages.ar.orderStatus, 'SHIPPED')).toBe('تم الشحن');
    expect(labelFor(commonMessages.ar.governorate, 'Basra')).toBe('البصرة');
    expect(labelFor(commonMessages.ar.orderStatus, 'ON_HOLD')).toBe('ON_HOLD');
    expect(labelFor(commonMessages.en.orderStatus, 'SHIPPED')).toBe('SHIPPED');
  });

  it('writes money with Western digits in Arabic and keeps the English look', () => {
    const arabic = createFormatters('ar').money(25000, 'IQD');
    expect(arabic).toContain('25,000');
    expect(arabic).toContain('د.ع');
    expect(createFormatters('en').money('25000', 'IQD')).toBe('IQD 25000');
  });
});
