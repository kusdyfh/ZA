import type { BrandStoryPageField, BrandStoryTextField } from '@za/shared';
import { defineMessages } from '@/lib/i18n';

/** What each text around the story is, as staff see it on the page. */
const FIELDS_EN: Record<BrandStoryTextField, string> = {
  eyebrow: 'Small line above the heading',
  title: 'Heading above the book',
  coverTitle: 'Cover: title',
  coverSubtitle: 'Cover: small line under the title',
  coverHint: 'Hint under the closed book',
  insideCover: 'Inside the cover: dedication',
  quote: 'Closing quote',
  quoteBy: 'Quote: signed by',
  endTitle: 'Last page: title',
  shopButton: 'Last page: shop button',
  readAgain: 'Last page: read-again button',
};

const FIELDS_AR: Record<BrandStoryTextField, string> = {
  eyebrow: 'السطر الصغير فوق العنوان',
  title: 'العنوان فوق الكتاب',
  coverTitle: 'الغلاف: العنوان',
  coverSubtitle: 'الغلاف: السطر الصغير تحت العنوان',
  coverHint: 'التلميح تحت الكتاب المغلق',
  insideCover: 'داخل الغلاف: الإهداء',
  quote: 'الاقتباس الختامي',
  quoteBy: 'الاقتباس: التوقيع',
  endTitle: 'الصفحة الأخيرة: العنوان',
  shopButton: 'الصفحة الأخيرة: زر التسوق',
  readAgain: 'الصفحة الأخيرة: زر القراءة من جديد',
};

const PAGE_FIELDS_EN: Record<BrandStoryPageField, string> = {
  eyebrow: 'Small line above the title',
  title: 'Title',
  text: 'Text',
};

const PAGE_FIELDS_AR: Record<BrandStoryPageField, string> = {
  eyebrow: 'السطر الصغير فوق العنوان',
  title: 'العنوان',
  text: 'النص',
};

/** Dashboard copy for the Brand story page. */
export const brandStoryMessages = defineMessages(
  {
    title: 'Brand story',
    description:
      'The book in the middle of the homepage tells your story in words: write its cover, its pages and its ending here.',
    howItWorks:
      'Write in Arabic or English. Each page holds a short passage — two or three sentences read best on a phone — so a longer story goes over more pages. A text you leave empty is left out of the book, except the few the book needs, which show their original.',
    lastSaved: (date: string) => `Last saved ${date}`,
    usingExample: 'Showing the example story — nothing saved yet.',
    viewHomepage: 'View the homepage',
    save: 'Save the story',
    saved: 'Brand story saved',
    savedHint: 'Open the homepage to read it in the book.',
    couldNotSave: "Couldn't save the story",
    couldNotLoad: "Couldn't load the brand story",
    fixProblems: 'Some pages need a fix — see the red notes.',
    unsavedChanges: 'You have unsaved changes.',
    discardChanges: 'Discard changes',
    homepageTitle: 'On the homepage',
    homepageHint: 'Whether the book shows, and the heading above it.',
    showBook: 'Show the book on the homepage',
    bookHidden:
      'The book is hidden: the homepage goes straight from the products to the Dress-Up section.',
    coverTitle: 'The cover',
    coverHint:
      'What visitors see before they open the book, and the page inside the cover.',
    pagesTitle: "The story's pages",
    pagesHint: (count: number, max: number) =>
      `${count} of ${max} pages, in reading order. A page needs a title or a text.`,
    pageLabel: (n: number) => `Page ${n}`,
    rightPage: 'right-hand page',
    leftPage: 'left-hand page',
    addPage: 'Add a page',
    pagesFull: (max: number) => `The book holds up to ${max} pages.`,
    moveUp: (n: number) => `Move page ${n} up`,
    moveDown: (n: number) => `Move page ${n} down`,
    removePage: (n: number) => `Remove page ${n}`,
    emptyPage: 'Write a title or a text, or remove this page.',
    endingTitle: 'The ending',
    endingHint:
      'The quote faces the last page; the last page leads to the shop and back to the cover.',
    layoutTitle: 'How the book opens',
    layoutHint:
      'Each pair is one open spread, as visitors see it. When a page is left over, a decorated page fills it so the quote always faces the last page.',
    layoutCover: 'Cover',
    layoutInsideCover: 'Inside cover',
    layoutQuote: 'Quote',
    layoutFlourish: 'Decoration',
    layoutEnd: 'Last page',
    untitledPage: 'Text only',
    characters: (count: number, limit: number) => `${count} / ${limit}`,
    emptyShowsOriginal: (text: string) =>
      `Empty — the store will show the original: ${text}`,
    emptyNotShown: 'Empty — not shown in the book.',
    quoteMarksAdded: 'Quotation marks are added for you.',
    fields: FIELDS_EN,
    pageFields: PAGE_FIELDS_EN,
  },
  {
    title: 'قصة البراند',
    description:
      'الكتاب في منتصف الصفحة الرئيسية يروي قصتكم بالكلمات: اكتب هنا غلافه وصفحاته وخاتمته.',
    howItWorks:
      'اكتب بالعربية أو الإنجليزية. كل صفحة تحمل مقطعًا قصيرًا — جملتان أو ثلاث تُقرأ بوضوح على الهاتف — فالقصة الأطول تتوزع على صفحات أكثر. النص الذي تتركه فارغًا لا يظهر في الكتاب، إلا القليل الذي يحتاجه الكتاب فيظهر نصه الأصلي.',
    lastSaved: (date: string) => `آخر حفظ ${date}`,
    usingExample: 'تظهر القصة المثال — لم يُحفظ شيء بعد.',
    viewHomepage: 'عرض الصفحة الرئيسية',
    save: 'حفظ القصة',
    saved: 'تم حفظ قصة البراند',
    savedHint: 'افتح الصفحة الرئيسية لتقرأها في الكتاب.',
    couldNotSave: 'تعذّر حفظ القصة',
    couldNotLoad: 'تعذّر تحميل قصة البراند',
    fixProblems: 'بعض الصفحات تحتاج تصحيحًا — انظر الملاحظات الحمراء.',
    unsavedChanges: 'لديك تغييرات غير محفوظة.',
    discardChanges: 'تجاهل التغييرات',
    homepageTitle: 'في الصفحة الرئيسية',
    homepageHint: 'إظهار الكتاب أو إخفاؤه، والعنوان فوقه.',
    showBook: 'إظهار الكتاب في الصفحة الرئيسية',
    bookHidden:
      'الكتاب مخفي: تنتقل الصفحة الرئيسية من المنتجات إلى قسم تلبيس الدمية مباشرة.',
    coverTitle: 'الغلاف',
    coverHint: 'ما يراه الزائر قبل أن يفتح الكتاب، والصفحة داخل الغلاف.',
    pagesTitle: 'صفحات القصة',
    pagesHint: (count: number, max: number) =>
      `${count} من ${max} صفحة، بترتيب القراءة. تحتاج كل صفحة إلى عنوان أو نص.`,
    pageLabel: (n: number) => `الصفحة ${n}`,
    rightPage: 'صفحة يمنى',
    leftPage: 'صفحة يسرى',
    addPage: 'إضافة صفحة',
    pagesFull: (max: number) => `يتسع الكتاب لـ ${max} صفحة كحد أقصى.`,
    moveUp: (n: number) => `تقديم الصفحة ${n}`,
    moveDown: (n: number) => `تأخير الصفحة ${n}`,
    removePage: (n: number) => `حذف الصفحة ${n}`,
    emptyPage: 'اكتب عنوانًا أو نصًا، أو احذف هذه الصفحة.',
    endingTitle: 'الخاتمة',
    endingHint:
      'الاقتباس يقابل الصفحة الأخيرة، والصفحة الأخيرة تقود إلى المتجر وتعيد إلى الغلاف.',
    layoutTitle: 'كيف يُفتح الكتاب',
    layoutHint:
      'كل زوج هو صفحتان متقابلتان كما يراهما الزائر. إذا بقيت صفحة وحدها تملؤها صفحة مزخرفة، ليقابل الاقتباس الصفحة الأخيرة دائمًا.',
    layoutCover: 'الغلاف',
    layoutInsideCover: 'داخل الغلاف',
    layoutQuote: 'الاقتباس',
    layoutFlourish: 'زخرفة',
    layoutEnd: 'الصفحة الأخيرة',
    untitledPage: 'نص فقط',
    characters: (count: number, limit: number) => `${count} من ${limit}`,
    emptyShowsOriginal: (text: string) =>
      `فارغ — سيظهر في المتجر النص الأصلي: ${text}`,
    emptyNotShown: 'فارغ — لا يظهر في الكتاب.',
    quoteMarksAdded: 'علامات الاقتباس تُضاف تلقائيًا.',
    fields: FIELDS_AR,
    pageFields: PAGE_FIELDS_AR,
  },
);
