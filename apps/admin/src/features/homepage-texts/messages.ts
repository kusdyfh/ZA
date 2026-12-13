import type { HomepageTextKey, HomepageTextSection } from '@za/shared';
import { defineMessages } from '@/lib/i18n';

interface SectionCopy {
  title: string;
  hint: string;
}

const card = (n: number, part: string) => `Card ${n}: ${part}`;
const cardAr = (n: number, part: string) => `البطاقة ${n}: ${part}`;

/** What each field is, as staff see it on the page. */
const FIELDS_EN: Record<HomepageTextKey, string> = {
  'hero.title': 'Headline',
  'hero.button': 'Button',

  'calligraphy.eyebrow': 'Line above the card',

  'characters.eyebrow': 'Small line above the heading',
  'characters.title': 'Heading',
  'characters.button': 'Sticker on every card',
  'characters.1.name': card(1, 'name'),
  'characters.1.tagline': card(1, 'line'),
  'characters.2.name': card(2, 'name'),
  'characters.2.tagline': card(2, 'line'),
  'characters.3.name': card(3, 'name'),
  'characters.3.tagline': card(3, 'line'),
  'characters.4.name': card(4, 'name'),
  'characters.4.tagline': card(4, 'line'),
  'characters.5.name': card(5, 'name'),
  'characters.5.tagline': card(5, 'line'),
  'characters.6.name': card(6, 'name'),
  'characters.6.tagline': card(6, 'line'),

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
  'showcase.viewAll': '"View all" link',

  'lookbook.eyebrow': 'Small line above the heading',
  'lookbook.title': 'Heading',
  'lookbook.coverTitle': 'Cover: title',
  'lookbook.coverSubtitle': 'Cover: small word under the title',
  'lookbook.coverHint': 'Hint under the closed book',
  'lookbook.insideCover': 'Inside the cover',
  'lookbook.introEyebrow': 'First page: small line',
  'lookbook.introTitle': 'First page: title',
  'lookbook.introText': 'First page: text',
  'lookbook.introNext': 'First page: "turn the page" line',
  'lookbook.look': 'Word before each look number',
  'lookbook.shopPiece': 'Product pages: button',
  'lookbook.quote': 'Closing page: quote',
  'lookbook.quoteBy': 'Closing page: signed by',
  'lookbook.endTitle': 'Last page: title',
  'lookbook.shopAll': 'Last page: shop button',
  'lookbook.readAgain': 'Last page: read-again button',

  'dressUp.eyebrow': 'Small line above the heading',
  'dressUp.title': 'Heading',
  'dressUp.label': 'Name of the look',

  'lifestyle.eyebrow': 'Small line above the heading',
  'lifestyle.title': 'Heading',
  'lifestyle.1.title': card(1, 'title'),
  'lifestyle.1.caption': card(1, 'line'),
  'lifestyle.2.title': card(2, 'title'),
  'lifestyle.2.caption': card(2, 'line'),
  'lifestyle.3.title': card(3, 'title'),
  'lifestyle.3.caption': card(3, 'line'),
  'lifestyle.4.title': card(4, 'title'),
  'lifestyle.4.caption': card(4, 'line'),

  'artwork.eyebrow': 'Small line above the heading',
  'artwork.title': 'Heading',
  'artwork.1': 'Slide 1 caption',
  'artwork.2': 'Slide 2 caption',
  'artwork.3': 'Slide 3 caption',
  'artwork.4': 'Slide 4 caption',

  'instagram.title': 'Heading',
  'instagram.button': 'Button',

  'newsletter.eyebrow': 'Small line above the title',
  'newsletter.title': 'Title',
  'newsletter.text': 'Text',
  'newsletter.button': 'Button',
  'newsletter.thanks': 'Thank-you line after subscribing',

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

  'characters.eyebrow': 'السطر الصغير فوق العنوان',
  'characters.title': 'العنوان',
  'characters.button': 'الملصق على كل بطاقة',
  'characters.1.name': cardAr(1, 'الاسم'),
  'characters.1.tagline': cardAr(1, 'السطر'),
  'characters.2.name': cardAr(2, 'الاسم'),
  'characters.2.tagline': cardAr(2, 'السطر'),
  'characters.3.name': cardAr(3, 'الاسم'),
  'characters.3.tagline': cardAr(3, 'السطر'),
  'characters.4.name': cardAr(4, 'الاسم'),
  'characters.4.tagline': cardAr(4, 'السطر'),
  'characters.5.name': cardAr(5, 'الاسم'),
  'characters.5.tagline': cardAr(5, 'السطر'),
  'characters.6.name': cardAr(6, 'الاسم'),
  'characters.6.tagline': cardAr(6, 'السطر'),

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
  'showcase.viewAll': 'رابط «عرض الكل»',

  'lookbook.eyebrow': 'السطر الصغير فوق العنوان',
  'lookbook.title': 'العنوان',
  'lookbook.coverTitle': 'الغلاف: العنوان',
  'lookbook.coverSubtitle': 'الغلاف: الكلمة الصغيرة تحت العنوان',
  'lookbook.coverHint': 'التلميح تحت الكتاب المغلق',
  'lookbook.insideCover': 'داخل الغلاف',
  'lookbook.introEyebrow': 'الصفحة الأولى: السطر الصغير',
  'lookbook.introTitle': 'الصفحة الأولى: العنوان',
  'lookbook.introText': 'الصفحة الأولى: النص',
  'lookbook.introNext': 'الصفحة الأولى: سطر «قلّب الصفحة»',
  'lookbook.look': 'الكلمة قبل رقم كل إطلالة',
  'lookbook.shopPiece': 'صفحات المنتجات: الزر',
  'lookbook.quote': 'الصفحة الختامية: الاقتباس',
  'lookbook.quoteBy': 'الصفحة الختامية: التوقيع',
  'lookbook.endTitle': 'الصفحة الأخيرة: العنوان',
  'lookbook.shopAll': 'الصفحة الأخيرة: زر التسوق',
  'lookbook.readAgain': 'الصفحة الأخيرة: زر القراءة من جديد',

  'dressUp.eyebrow': 'السطر الصغير فوق العنوان',
  'dressUp.title': 'العنوان',
  'dressUp.label': 'اسم الإطلالة',

  'lifestyle.eyebrow': 'السطر الصغير فوق العنوان',
  'lifestyle.title': 'العنوان',
  'lifestyle.1.title': cardAr(1, 'العنوان'),
  'lifestyle.1.caption': cardAr(1, 'السطر'),
  'lifestyle.2.title': cardAr(2, 'العنوان'),
  'lifestyle.2.caption': cardAr(2, 'السطر'),
  'lifestyle.3.title': cardAr(3, 'العنوان'),
  'lifestyle.3.caption': cardAr(3, 'السطر'),
  'lifestyle.4.title': cardAr(4, 'العنوان'),
  'lifestyle.4.caption': cardAr(4, 'السطر'),

  'artwork.eyebrow': 'السطر الصغير فوق العنوان',
  'artwork.title': 'العنوان',
  'artwork.1': 'عبارة الشريحة 1',
  'artwork.2': 'عبارة الشريحة 2',
  'artwork.3': 'عبارة الشريحة 3',
  'artwork.4': 'عبارة الشريحة 4',

  'instagram.title': 'العنوان',
  'instagram.button': 'الزر',

  'newsletter.eyebrow': 'السطر الصغير فوق العنوان',
  'newsletter.title': 'العنوان',
  'newsletter.text': 'النص',
  'newsletter.button': 'الزر',
  'newsletter.thanks': 'رسالة الشكر بعد الاشتراك',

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
  characters: {
    title: 'Character Showcase',
    hint: 'Six cards that scroll sideways, each with a name and a short line.',
  },
  artWall: {
    title: 'Art / Story Wall',
    hint: 'Three framed panels on the pink wall: the featured collection, a quote, and your story.',
  },
  showcase: {
    title: '10 Products Showcase',
    hint: 'The grid of chosen products.',
  },
  lookbook: {
    title: 'The book (The ZA Edit)',
    hint: 'The book visitors open and page through: its cover, first page, product pages and last page.',
  },
  dressUp: {
    title: 'Doll Dress-Up',
    hint: 'The section where visitors try pieces on the doll.',
  },
  lifestyle: {
    title: 'Medical Lifestyle',
    hint: 'Four small cards about moments of the day.',
  },
  artwork: {
    title: 'Rotating Artwork',
    hint: 'Decorative slides that change by themselves, each with a short caption.',
  },
  instagram: {
    title: 'Instagram',
    hint: 'The heading under your Instagram name, and the button.',
  },
  newsletter: {
    title: 'Newsletter',
    hint: 'The pink sign-up box near the end of the page.',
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
  characters: {
    title: 'بطاقات الشخصيات',
    hint: 'ست بطاقات تتحرك جانبيًا، لكل بطاقة اسم وسطر قصير.',
  },
  artWall: {
    title: 'جدار الفن والقصة',
    hint: 'ثلاث لوحات معلّقة على الجدار الوردي: المجموعة المميزة، والاقتباس، وقصتكم.',
  },
  showcase: {
    title: 'عرض المنتجات',
    hint: 'شبكة المنتجات المختارة.',
  },
  lookbook: {
    title: 'الكتاب (The ZA Edit)',
    hint: 'الكتاب الذي يفتحه الزائر ويقلّب صفحاته: الغلاف، والصفحة الأولى، وصفحات المنتجات، والصفحة الأخيرة.',
  },
  dressUp: {
    title: 'تلبيس الدمية',
    hint: 'القسم الذي يجرّب فيه الزائر القطع على الدمية.',
  },
  lifestyle: {
    title: 'أسلوب الحياة',
    hint: 'أربع بطاقات صغيرة عن لحظات اليوم.',
  },
  artwork: {
    title: 'الرسومات المتحركة',
    hint: 'شرائح زخرفية تتبدل وحدها، ولكل شريحة عبارة قصيرة.',
  },
  instagram: {
    title: 'إنستغرام',
    hint: 'العنوان تحت اسم حسابكم في إنستغرام، والزر.',
  },
  newsletter: {
    title: 'النشرة البريدية',
    hint: 'مربع الاشتراك الوردي قرب نهاية الصفحة.',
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
    sections: SECTIONS_AR,
    fields: FIELDS_AR,
  },
);
