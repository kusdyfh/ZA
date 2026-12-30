import type { HomepageTextKey, HomepageTextSection } from '@za/shared';
import { defineMessages } from '@/lib/i18n';

interface SectionCopy {
  title: string;
  hint: string;
}

/** What each field is, as staff see it on the page. */
const FIELDS_EN: Record<HomepageTextKey, string> = {
  'hero.title': 'Headline',
  'hero.button': 'Button',

  'calligraphy.eyebrow': 'Line above the card',

  'artWall.eyebrow': 'Small line above the heading',
  'artWall.title': 'Heading',
  'artWall.featured.eyebrow': 'First panel: small line',
  'artWall.featured.title': 'First panel: title',
  'artWall.featured.text': 'First panel: text',
  'artWall.quote': 'Quote panel: quote',
  'artWall.quoteBy': 'Quote panel: signed by',
  'artWall.story.eyebrow': 'Story panel: small line',
  'artWall.story.title': 'Story panel: title',
  'artWall.story.text': 'Story panel: text',
  'artWall.story.sticker': 'Story panel: sticker',

  'showcase.eyebrow': 'Small line above the heading',
  'showcase.title': 'Heading',
  'showcase.note': 'Title of the note on the box door',
  'showcase.close': 'Button that closes the box',
  'showcase.ready': 'Title once the box is closed',
  'showcase.checkout': 'Button that continues to the order',
  'showcase.viewAll': 'Link to all products',

  'greetingCard.ribbon': 'On the yellow ribbon',
  'greetingCard.message': 'The words in the middle',

  'dressUp.eyebrow': 'Small line above the heading',
  'dressUp.title': 'Heading',
  'dressUp.label': 'Name of the look',

  'artwork.eyebrow': 'Small line above the heading',
  'artwork.title': 'Heading',
  'artwork.1': 'Slide 1 caption',
  'artwork.2': 'Slide 2 caption',
  'artwork.3': 'Slide 3 caption',
  'artwork.4': 'Slide 4 caption',

  'instagram.title': 'Heading',
  'instagram.button': 'Button',

  'collaborate.eyebrow': 'Small line above the title',
  'collaborate.title': 'Title',
  'collaborate.text': 'Text',
  'collaborate.email': 'Name of the email field',
  'collaborate.account': 'Name of the account field',
  'collaborate.followers': 'Name of the followers field',
  'collaborate.button': 'Button',
  'collaborate.thanks': 'Thank-you line after sending',

  'trust.1.title': 'Badge 1: title',
  'trust.1.text': 'Badge 1: line',
  'trust.2.title': 'Badge 2: title',
  'trust.2.text': 'Badge 2: line',
  'trust.3.title': 'Badge 3: title',
  'trust.3.text': 'Badge 3: line',
  'trust.4.title': 'Badge 4: title',
  'trust.4.text': 'Badge 4: line',
};

const FIELDS_AR: Record<HomepageTextKey, string> = {
  'hero.title': 'العنوان الكبير',
  'hero.button': 'الزر',

  'calligraphy.eyebrow': 'السطر فوق البطاقة',

  'artWall.eyebrow': 'السطر الصغير فوق العنوان',
  'artWall.title': 'العنوان',
  'artWall.featured.eyebrow': 'اللوحة الأولى: السطر الصغير',
  'artWall.featured.title': 'اللوحة الأولى: العنوان',
  'artWall.featured.text': 'اللوحة الأولى: النص',
  'artWall.quote': 'لوحة الاقتباس: الاقتباس',
  'artWall.quoteBy': 'لوحة الاقتباس: التوقيع',
  'artWall.story.eyebrow': 'لوحة القصة: السطر الصغير',
  'artWall.story.title': 'لوحة القصة: العنوان',
  'artWall.story.text': 'لوحة القصة: النص',
  'artWall.story.sticker': 'لوحة القصة: الملصق',

  'showcase.eyebrow': 'السطر الصغير فوق العنوان',
  'showcase.title': 'العنوان',
  'showcase.note': 'عنوان الورقة على باب الصندوق',
  'showcase.close': 'زر إقفال الصندوق',
  'showcase.ready': 'العنوان بعد إقفال الصندوق',
  'showcase.checkout': 'زر إكمال الطلب',
  'showcase.viewAll': 'رابط كل المنتجات',

  'greetingCard.ribbon': 'على الشريط الأصفر',
  'greetingCard.message': 'الكلام في الوسط',

  'dressUp.eyebrow': 'السطر الصغير فوق العنوان',
  'dressUp.title': 'العنوان',
  'dressUp.label': 'اسم الإطلالة',

  'artwork.eyebrow': 'السطر الصغير فوق العنوان',
  'artwork.title': 'العنوان',
  'artwork.1': 'عبارة الشريحة 1',
  'artwork.2': 'عبارة الشريحة 2',
  'artwork.3': 'عبارة الشريحة 3',
  'artwork.4': 'عبارة الشريحة 4',

  'instagram.title': 'العنوان',
  'instagram.button': 'الزر',

  'collaborate.eyebrow': 'السطر الصغير فوق العنوان',
  'collaborate.title': 'العنوان',
  'collaborate.text': 'النص',
  'collaborate.email': 'اسم خانة البريد',
  'collaborate.account': 'اسم خانة الحساب',
  'collaborate.followers': 'اسم خانة المتابعين',
  'collaborate.button': 'الزر',
  'collaborate.thanks': 'رسالة الشكر بعد الإرسال',

  'trust.1.title': 'الشارة 1: العنوان',
  'trust.1.text': 'الشارة 1: السطر',
  'trust.2.title': 'الشارة 2: العنوان',
  'trust.2.text': 'الشارة 2: السطر',
  'trust.3.title': 'الشارة 3: العنوان',
  'trust.3.text': 'الشارة 3: السطر',
  'trust.4.title': 'الشارة 4: العنوان',
  'trust.4.text': 'الشارة 4: السطر',
};

/** Where each section is on the page. */
const SECTIONS_EN: Record<HomepageTextSection, SectionCopy> = {
  hero: {
    title: 'Top banner',
    hint: 'The first thing visitors see: the headline beside the illustrated girl, and the button under it.',
  },
  calligraphy: {
    title: 'Calligraphy card',
    hint: 'The small line above the hand-lettered card. The calligraphy itself is a picture and does not change here.',
  },
  artWall: {
    title: 'Art / Story Wall',
    hint: 'Three framed panels on the pink wall: the featured collection, a quote, and your story.',
  },
  showcase: {
    title: 'Pack Your Box',
    hint: 'The ZA box: visitors pick outfits from the rail and see them inside the box. Each piece goes to their cart once its size is chosen. Write the heading in Arabic and the whole section turns to Arabic.',
  },
  greetingCard: {
    title: 'Greeting card',
    hint: 'The free card that goes into the box with the first piece. These are the words every card carries; a customer can write her own in place of the middle ones, for her order only. English words are set in capitals, with a heart for every O.',
  },
  dressUp: {
    title: 'Doll Dress-Up',
    hint: 'The section where visitors try pieces on the doll.',
  },
  artwork: {
    title: 'Rotating Artwork',
    hint: 'Decorative slides that change by themselves, each with a short caption.',
  },
  instagram: {
    title: 'Instagram',
    hint: 'The heading under your Instagram name, and the button.',
  },
  collaborate: {
    title: 'Join the club',
    hint: 'Invites public figures and creators to leave their email; what they send arrives in “Collaborations”. Write the field names in Arabic and the whole form turns to Arabic.',
  },
  trust: {
    title: 'Trust badges',
    hint: 'The four promises at the very bottom of the page.',
  },
};

const SECTIONS_AR: Record<HomepageTextSection, SectionCopy> = {
  hero: {
    title: 'الواجهة الرئيسية',
    hint: 'أول ما يراه الزائر: العنوان الكبير بجانب رسمة البنت، والزر تحته.',
  },
  calligraphy: {
    title: 'بطاقة الخط العربي',
    hint: 'السطر الصغير فوق بطاقة الخط. عبارة الخط نفسها صورة ولا تتغير من هنا.',
  },
  artWall: {
    title: 'جدار الفن والقصة',
    hint: 'ثلاث لوحات معلّقة على الجدار الوردي: المجموعة المميزة، والاقتباس، وقصتكم.',
  },
  showcase: {
    title: 'رتّبي صندوقك',
    hint: 'صندوق ZA: يختار الزائر القطع من العلّاقة ويراها داخل الصندوق، وتدخل كل قطعة سلة المشتريات بعد اختيار مقاسها. إذا كُتب العنوان بالعربية صار القسم كله بالعربية.',
  },
  greetingCard: {
    title: 'بطاقة الهدية',
    hint: 'البطاقة المجانية التي تنزل في الصندوق مع أول قطعة. هذا الكلام الثابت على كل البطاقات، وتقدر الزبونة أن تكتب كلامها مكان كلام الوسط لطلبها فقط. الكلام الإنكليزي يظهر بأحرف كبيرة، ومكان كل حرف O قلب.',
  },
  dressUp: {
    title: 'تلبيس الدمية',
    hint: 'القسم الذي يجرّب فيه الزائر القطع على الدمية.',
  },
  artwork: {
    title: 'الرسومات المتحركة',
    hint: 'شرائح زخرفية تتبدل وحدها، ولكل شريحة عبارة قصيرة.',
  },
  instagram: {
    title: 'إنستغرام',
    hint: 'العنوان تحت اسم حسابكم في إنستغرام، والزر.',
  },
  collaborate: {
    title: 'دعوة المشاهير (Join the club)',
    hint: 'تدعو المشاهير وصنّاع المحتوى إلى ترك بريدهم وحسابهم، وتصل طلباتهم إلى «طلبات التعاون». عند كتابة أسماء الخانات بالعربية تتحول الاستمارة كلها إلى العربية.',
  },
  trust: {
    title: 'شارات الثقة',
    hint: 'الوعود الأربعة في أسفل الصفحة.',
  },
};

/** Dashboard copy for the Homepage texts page. */
export const homepageTextsMessages = defineMessages(
  {
    title: 'Homepage texts',
    description:
      "Change the headings and words of every section on the store's homepage. The pictures, products and layout stay as they are.",
    howItWorks:
      'Write in Arabic or English. A field you clear goes back to its original text. Saved changes appear on the store the next time the homepage is opened.',
    sectionsNav: 'Sections',
    lastSaved: (date: string) => `Last saved ${date}`,
    usingOriginals: 'Showing the original texts — nothing saved yet.',
    viewHomepage: 'View the homepage',
    save: 'Save texts',
    saved: 'Homepage texts saved',
    savedHint: 'Open the homepage to see them.',
    couldNotSave: "Couldn't save the texts",
    couldNotLoad: "Couldn't load the homepage texts",
    unsavedChanges: 'You have unsaved changes.',
    discardChanges: 'Discard changes',
    restore: 'Restore original',
    restoreSection: 'Restore this section',
    sectionRestored:
      'Original texts are back in this section — save to keep them.',
    editedCount: (count: number) => `${count} edited`,
    originalText: (text: string) => `Original: ${text}`,
    emptyShowsOriginal: (text: string) =>
      `Empty — the store will show the original: ${text}`,
    quoteMarksAdded: 'Quotation marks are added for you.',
    bookTitle: 'The book',
    bookMoved:
      'The book in the middle of the homepage tells your brand story now, in words only. Its cover and pages are written on a page of their own.',
    writeBrandStory: 'Write the brand story',
    sections: SECTIONS_EN,
    fields: FIELDS_EN,
  },
  {
    title: 'نصوص الصفحة الرئيسية',
    description:
      'غيّر عناوين وكتابات كل قسم في الصفحة الرئيسية للمتجر. الصور والمنتجات وترتيب الصفحة تبقى كما هي.',
    howItWorks:
      'اكتب بالعربية أو الإنجليزية. الحقل الذي تفرغه يرجع إلى نصه الأصلي. التغييرات المحفوظة تظهر في المتجر عند فتح الصفحة الرئيسية من جديد.',
    sectionsNav: 'الأقسام',
    lastSaved: (date: string) => `آخر حفظ ${date}`,
    usingOriginals: 'تظهر النصوص الأصلية — لم يُحفظ أي تعديل بعد.',
    viewHomepage: 'عرض الصفحة الرئيسية',
    save: 'حفظ النصوص',
    saved: 'تم حفظ نصوص الصفحة الرئيسية',
    savedHint: 'افتح الصفحة الرئيسية لتراها.',
    couldNotSave: 'تعذّر حفظ النصوص',
    couldNotLoad: 'تعذّر تحميل نصوص الصفحة الرئيسية',
    unsavedChanges: 'لديك تغييرات غير محفوظة.',
    discardChanges: 'تجاهل التغييرات',
    restore: 'استرجاع الأصلي',
    restoreSection: 'استرجاع نصوص القسم',
    sectionRestored: 'رجعت النصوص الأصلية لهذا القسم — احفظ لتثبيتها.',
    editedCount: (count: number) => `معدّل: ${count}`,
    originalText: (text: string) => `النص الأصلي: ${text}`,
    emptyShowsOriginal: (text: string) =>
      `فارغ — سيظهر في المتجر النص الأصلي: ${text}`,
    quoteMarksAdded: 'علامات الاقتباس تُضاف تلقائيًا.',
    bookTitle: 'الكتاب',
    bookMoved:
      'الكتاب في منتصف الصفحة الرئيسية صار يروي قصة البراند بالكلمات فقط. غلافه وصفحاته تُكتب في صفحة خاصة بها.',
    writeBrandStory: 'كتابة قصة البراند',
    sections: SECTIONS_AR,
    fields: FIELDS_AR,
  },
);
