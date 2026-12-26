import { formatCurrency } from '@za/shared';

/**
 * The section's own few words, in the language of its title: staff write the
 * title and the button labels (admin → Homepage texts), so these follow.
 */
export interface BoxWords {
  rail: string;
  count: (pieces: number) => string;
  total: string;
  price: (amount: number, currency: string) => string;
  /** Before a price that depends on the size. */
  from: (price: string) => string;
  color: string;
  size: string;
  oneSize: string;
  /** Under a piece whose size isn't chosen yet. */
  sizeForCart: string;
  /** Over the closed box, while it is empty. */
  start: string;
  empty: string;
  chooseSize: string;
  details: string;
  remove: string;
  inCart: string;
  adding: string;
  full: (limit: number) => string;
  notAdded: string;
  notRemoved: string;
  retry: string;
  allInCart: string;
  reopen: string;
  another: string;
}

const ENGLISH: BoxWords = {
  rail: 'Clothes rail',
  count: (pieces) => (pieces === 1 ? '1 piece' : `${pieces} pieces`),
  total: 'Total',
  price: (amount, currency) => formatCurrency(amount, { currency }),
  from: (price) => `from ${price}`,
  color: 'Color',
  size: 'Size',
  oneSize: 'One size',
  sizeForCart: 'Choose a size and it goes in your cart.',
  start: 'Tap an outfit, or drag it into the box.',
  empty: 'The box is empty. Pick an outfit from the rail.',
  chooseSize: 'Choose a size first',
  details: 'Details',
  remove: 'Take it out',
  inCart: 'In your cart',
  adding: 'Adding to your cart…',
  full: (limit) =>
    `The box holds ${limit} pieces. Take one out to add another.`,
  notAdded: "It didn't reach your cart. Check your connection.",
  notRemoved: "It's still in your cart. Check your connection.",
  retry: 'Try again',
  allInCart: 'Everything in it is in your cart.',
  reopen: 'Open it again',
  another: 'Pack another box',
};

const ARABIC: BoxWords = {
  rail: 'علّاقة الملابس',
  count: (pieces) =>
    pieces === 1 ? 'قطعة واحدة' : pieces === 2 ? 'قطعتان' : `${pieces} قطع`,
  total: 'المجموع',
  price: (amount, currency) =>
    currency === 'IQD'
      ? `${amount.toLocaleString('en-US')} د.ع`
      : formatCurrency(amount, { currency }),
  from: (price) => `من ${price}`,
  color: 'اللون',
  size: 'المقاس',
  oneSize: 'مقاس واحد',
  sizeForCart: 'اختاري المقاس حتى تنضاف إلى السلة.',
  start: 'اضغطي على قطعة أو اسحبيها إلى الصندوق.',
  empty: 'الصندوق فارغ. اختاري قطعة من العلّاقة.',
  chooseSize: 'اختاري المقاس أولًا',
  details: 'التفاصيل',
  remove: 'أخرجيها',
  inCart: 'في السلة',
  adding: 'نضيفها إلى السلة…',
  full: (limit) => `الصندوق يتسع لـ ${limit} قطع. أخرجي واحدة حتى تضيفي غيرها.`,
  notAdded: 'لم تصل إلى السلة. تأكدي من الاتصال.',
  notRemoved: 'ما زالت في السلة. تأكدي من الاتصال.',
  retry: 'أعيدي المحاولة',
  allInCart: 'كل ما فيه موجود في سلة المشتريات.',
  reopen: 'افتحيه من جديد',
  another: 'صندوق آخر',
};

export function boxWords(isArabic: boolean): BoxWords {
  return isArabic ? ARABIC : ENGLISH;
}
