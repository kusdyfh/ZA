import type {
  DollDiscountKind,
  DollTextField,
  DollWordField,
} from '@za/shared';
import { defineMessages } from '@/lib/i18n';

/** What each text is, as staff see it on the page. */
const TEXTS_EN: Record<DollTextField, string> = {
  eyebrow: 'Small line above the heading',
  title: 'Heading',
  pick: 'Beside the cabinet, until a doll is picked',
  slipTitle: 'Title of the paper',
  nameLabel: 'Word before her name',
  doseLabel: 'Word before the dose',
  dose: 'The dose',
  durationLabel: 'Word before the duration',
  duration: 'The duration',
  noteLabel: 'Word before the note',
  note: 'The note',
  withScrub: 'Before the price with a scrub',
  slipButton: 'Button',
  soldOut: 'When she is sold out',
  twinTitle: 'Title, when she has the scrub’s color',
  twinText: 'Text, when she has the scrub’s color',
  friendTitle: 'Title, when her color is another',
  friendText: 'Text, when her color is another',
};

const TEXTS_AR: Record<DollTextField, string> = {
  eyebrow: 'السطر الصغير فوق العنوان',
  title: 'العنوان',
  pick: 'بجانب الخزانة، قبل اختيار دمية',
  slipTitle: 'عنوان الورقة',
  nameLabel: 'الكلمة قبل اسمها',
  doseLabel: 'الكلمة قبل الجرعة',
  dose: 'الجرعة',
  durationLabel: 'الكلمة قبل المدة',
  duration: 'المدة',
  noteLabel: 'الكلمة قبل الملاحظة',
  note: 'الملاحظة',
  withScrub: 'الكلام قبل السعر مع السكراب',
  slipButton: 'الزر',
  soldOut: 'عند نفادها',
  twinTitle: 'العنوان حين تكون بلون السكراب',
  twinText: 'النص حين تكون بلون السكراب',
  friendTitle: 'العنوان حين تكون بلون آخر',
  friendText: 'النص حين تكون بلون آخر',
};

const WORDS_EN: Record<DollWordField, string> = {
  name: 'Her name',
  dose: 'Her dose',
  duration: 'Her duration',
  note: 'Her note',
};

const WORDS_AR: Record<DollWordField, string> = {
  name: 'اسمها',
  dose: 'جرعتها',
  duration: 'مدتها',
  note: 'ملاحظتها',
};

const KINDS_EN: Record<DollDiscountKind, string> = {
  amount: 'An amount off her price',
  percent: 'A percentage off her price',
  price: 'A price of its own',
};

const KINDS_AR: Record<DollDiscountKind, string> = {
  amount: 'مبلغ يُخصم من سعرها',
  percent: 'نسبة تُخصم من سعرها',
  price: 'سعر خاص مع السكراب',
};

/** Dashboard copy for the Dolls page. */
export const dollMessages = defineMessages(
  {
    title: 'Dolls',
    description:
      'The doll cabinet on the homepage, the prescription beside each doll, and what she costs with a scrub.',
    howItWorks:
      'A doll is a product like any other: on the Products page give it its price, stock and photos, and tick “Doll Cabinet” under Homepage placement. Each of its colors is one doll.',
    noDolls:
      'No published product is ticked for the Doll Cabinet yet, so the store shows none of this. What you save here waits for the first doll.',
    dollsNotLoaded: "Couldn't load the dolls, so their own words aren't shown.",
    openProducts: 'Open the products',
    lastSaved: (date: string) => `Last saved ${date}`,
    neverSaved: 'Showing the original texts — nothing saved yet.',
    viewHomepage: 'View the homepage',
    save: 'Save the dolls',
    saved: 'Dolls saved',
    savedHint: 'Open the store to see them.',
    couldNotSave: "Couldn't save the dolls",
    couldNotLoad: "Couldn't load the dolls' settings",
    fixProblems: 'Something needs a fix — see the red notes.',
    unsavedChanges: 'You have unsaved changes.',
    discardChanges: 'Discard changes',
    emptyShowsOriginal: (text: string) =>
      `Empty — the store will show the original: ${text}`,
    emptyNotShown: 'Empty — not shown.',
    texts: TEXTS_EN,

    discountTitle: 'Discount with a scrub',
    discountHint:
      'A customer who buys a scrub and adds a doll pays less for the doll. One doll for each scrub: two scrubs make two dolls cheaper.',
    discountOn: 'Make a doll cheaper with a scrub',
    discountKind: 'Kind of discount',
    kinds: KINDS_EN,
    values: {
      amount: 'Amount off (dinars)',
      percent: 'Percentage off (%)',
      price: 'Her price with a scrub (dinars)',
    } satisfies Record<DollDiscountKind, string>,
    valueProblems: {
      amount: 'Write a whole number above zero.',
      percent: 'Write a whole number from 1 to 100.',
      price: 'Write her price, or 0 to give her as a gift with the scrub.',
    } satisfies Record<DollDiscountKind, string>,
    percentRounded:
      'The price goes to the nearest 250 dinars, so it can be paid in cash.',
    priceAlone: 'Her price alone',
    priceWithScrub: 'With a scrub',
    examplePrice: 'an example',
    noSaving: 'no discount: it isn’t lower than her price',
    gift: 'a gift',

    slipTitle: 'The prescription',
    slipHint:
      'The paper beside the doll a customer picks. This is printed for every doll; each can have words of her own, further down.',
    nameIsHers:
      'After it comes the doll’s name: her product’s, unless you write one of her own below.',
    preview: 'As customers see it',
    previewDoll: 'Show the prescription of',
    exampleDoll: 'ZA Doll',

    wordsTitle: 'Each doll’s own words',
    wordsHint:
      'Leave a box empty to print what all dolls share, which shows in it in grey.',
    words: WORDS_EN,
    soldOutNow: 'Sold out',
    noPhoto: 'Not in the store until she has a photo',

    homepageTitle: 'On the homepage',
    homepageHint: 'The cabinet the dolls stand in, and the heading above it.',
    showCabinet: 'Show the cabinet on the homepage',
    cabinetHidden: 'The homepage goes on without the cabinet.',

    twinCardTitle: 'On each scrub’s page',
    twinCardHint:
      'A doll offered with the scrub, in its color when there is one. A tap on it opens the pharmacy’s page with her in front.',
    showTwin: 'Offer a doll on the scrubs’ pages',
    twinHidden:
      'No doll is offered on the scrubs’ pages. The discount still counts in the cart while it is on.',
  },
  {
    title: 'الدمى',
    description:
      'خزانة الدمى في الصفحة الرئيسية، والراجيتة بجانب كل دمية، وسعرها مع السكراب.',
    howItWorks:
      'الدمية منتج مثل غيره: أعطه من صفحة المنتجات سعره وكميته وصوره، وعلّم «خزانة الدمى» في «الظهور في الصفحة الرئيسية». كل لون من ألوانه دمية.',
    noDolls:
      'لا يوجد بعد منتج منشور عليه علامة «خزانة الدمى»، لذلك لا يظهر شيء من هذا في المتجر. ما تحفظه هنا ينتظر أول دمية.',
    dollsNotLoaded: 'تعذّر تحميل الدمى، لذلك لا يظهر كلامها الخاص هنا.',
    openProducts: 'فتح المنتجات',
    lastSaved: (date: string) => `آخر حفظ ${date}`,
    neverSaved: 'تظهر النصوص الأصلية — لم يُحفظ شيء بعد.',
    viewHomepage: 'عرض الصفحة الرئيسية',
    save: 'حفظ الدمى',
    saved: 'تم حفظ الدمى',
    savedHint: 'افتح المتجر لتراها.',
    couldNotSave: 'تعذّر حفظ الدمى',
    couldNotLoad: 'تعذّر تحميل إعدادات الدمى',
    fixProblems: 'شيء ما يحتاج تصحيحًا — انظر الملاحظات الحمراء.',
    unsavedChanges: 'لديك تغييرات غير محفوظة.',
    discardChanges: 'تجاهل التغييرات',
    emptyShowsOriginal: (text: string) =>
      `فارغ — سيظهر في المتجر النص الأصلي: ${text}`,
    emptyNotShown: 'فارغ — لا يظهر.',
    texts: TEXTS_AR,

    discountTitle: 'الخصم مع السكراب',
    discountHint:
      'الزبونة التي تشتري سكراب وتضيف دمية تدفع سعرًا أقل للدمية. دمية واحدة لكل سكراب: سكرابان يخفّضان سعر دميتين.',
    discountOn: 'تخفيض سعر الدمية مع السكراب',
    discountKind: 'نوع الخصم',
    kinds: KINDS_AR,
    values: {
      amount: 'المبلغ المخصوم (بالدينار)',
      percent: 'النسبة المخصومة (%)',
      price: 'سعرها مع السكراب (بالدينار)',
    },
    valueProblems: {
      amount: 'اكتب رقمًا صحيحًا أكبر من صفر.',
      percent: 'اكتب رقمًا صحيحًا من 1 إلى 100.',
      price: 'اكتب سعرها، أو 0 لتكون هدية مع السكراب.',
    },
    percentRounded: 'يُقرَّب السعر إلى أقرب 250 دينارًا ليُدفع نقدًا.',
    priceAlone: 'سعرها وحدها',
    priceWithScrub: 'مع السكراب',
    examplePrice: 'مثال',
    noSaving: 'بلا خصم: ليس أقل من سعرها',
    gift: 'هدية',

    slipTitle: 'الراجيتة',
    slipHint:
      'الورقة بجانب الدمية التي تختارها الزبونة. ما تكتبه هنا يُطبع لكل الدمى، ويمكن أن يكون لكل دمية كلامها الخاص في الأسفل.',
    nameIsHers:
      'بعدها يأتي اسم الدمية: اسم منتجها، إلا إذا كتبت لها اسمًا خاصًا في الأسفل.',
    preview: 'كما تراها الزبونة',
    previewDoll: 'عرض راجيتة',
    exampleDoll: 'دمية ZA',

    wordsTitle: 'كلام كل دمية',
    wordsHint:
      'اترك الخانة فارغة ليُطبع الكلام المشترك بين الدمى، وهو الظاهر فيها باللون الرمادي.',
    words: WORDS_AR,
    soldOutNow: 'نفدت',
    noPhoto: 'لا تظهر في المتجر حتى تضيف صورتها',

    homepageTitle: 'في الصفحة الرئيسية',
    homepageHint: 'الخزانة التي تقف فيها الدمى، والعنوان فوقها.',
    showCabinet: 'إظهار الخزانة في الصفحة الرئيسية',
    cabinetHidden: 'تكمل الصفحة الرئيسية بلا الخزانة.',

    twinCardTitle: 'في صفحة كل سكراب',
    twinCardHint:
      'دمية تُعرض مع السكراب، بلونه إن وُجدت. الضغط عليها يفتح صفحة الصيدلية وهي في المقدمة.',
    showTwin: 'عرض دمية في صفحات السكراب',
    twinHidden:
      'لا تُعرض دمية في صفحات السكراب. ويبقى الخصم يُحسب في السلة ما دام مفعّلًا.',
  },
);
