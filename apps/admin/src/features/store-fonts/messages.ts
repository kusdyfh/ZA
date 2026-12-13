import type { ArabicFontId, StoreFontRole } from '@za/shared';
import { defineMessages } from '@/lib/i18n';

interface RoleCopy {
  title: string;
  hint: string;
}

/**
 * What each font sample says. Arabic in both languages of the dashboard: the
 * point is to see the Arabic letters. The second line shows the Arabic font
 * beside ZA's English one.
 */
export const FONT_SAMPLES: Readonly<
  Record<StoreFontRole, { text: string; pairing: string }>
> = {
  display: {
    text: 'قطع ناعمة، لمناوبة هادئة',
    pairing: 'The ZA Edit — تشكيلة الشتاء',
  },
  body: {
    text: 'سكرابات مريحة بخامة ناعمة تتنفس طوال المناوبة، مع توصيل لكل المحافظات.',
    pairing: 'Soft Jogger بلون Dusty Rose — 35,000 د.ع',
  },
  script: {
    text: 'اختيارنا لكِ هذا الأسبوع ♡',
    pairing: 'made with love — صُنعت لكِ',
  },
};

/** The preview's little store section, also always in Arabic. */
export const PREVIEW_COPY = {
  eyebrow: 'اختيار ZA لهذا الموسم ♡',
  title: 'قطع ناعمة، لمناوبة هادئة',
  text: 'سكرابات مريحة بخامة ناعمة تتنفس طوال المناوبة. اختاري لونك ومقاسك، ونوصلها لباب بيتك في كل المحافظات.',
  button: 'تسوّقي الآن',
  price: '35,000 د.ع',
} as const;

const FONTS_EN: Record<ArabicFontId, string> = {
  'el-messiri':
    "Elegant and soft, with a calligrapher's touch. The closest match to ZA's headings.",
  'markazi-text': 'Calm, contemporary Naskh. Easy to read.',
  amiri: 'Classic, bookish Naskh with a luxurious feel.',
  mirza: 'Graceful Naskh with a light decorative touch.',
  'noto-naskh-arabic': 'Clear, balanced Naskh.',
  fustat: 'Modern, with the warmth of handwriting.',
  'reem-kufi': 'Geometric Kufi with a fashion-magazine feel.',
  kufam: 'Wide Kufi with a strong presence.',
  changa: 'Compact, modern Kufi.',
  alexandria: 'Modern and clear, with geometric lines.',
  zain: 'Soft, modern and generously sized.',
  lemonada: 'Rounded, warm and cheerful.',
  marhey: 'Playful and lively, at home beside illustrations.',
  'baloo-bhaijaan-2': 'Round and friendly.',
  'aref-ruqaa': 'Ruqaa: reads like real handwriting.',
  ruwudu: 'Inspired by Ruqaa, neat and elegant.',
  rubik: "Modern with softened corners. The closest match to ZA's text.",
  tajawal: 'Light and elegant, a favourite of fashion stores.',
  almarai: 'Very clean and clear.',
  'ibm-plex-sans-arabic':
    "Balanced and orderly. The dashboard's own Arabic font.",
  cairo: 'Modern, familiar and easy to read.',
  'readex-pro': 'Wide and comfortable to read on a phone.',
  'noto-sans-arabic': 'Neutral and clear.',
  'noto-kufi-arabic': 'A clear Kufi for text.',
  vazirmatn: 'Simple and balanced.',
  beiruti: 'Compact and modern, with an elegant texture.',
  'playpen-sans-arabic': 'Casual handwriting, as if with a felt pen.',
};

const FONTS_AR: Record<ArabicFontId, string> = {
  'el-messiri': 'أنيق وناعم بلمسة خطاط، والأقرب لعناوين ZA.',
  'markazi-text': 'نسخ معاصر هادئ وسهل القراءة.',
  amiri: 'نسخ كلاسيكي بطابع الكتب وإحساس فاخر.',
  mirza: 'نسخ رشيق بلمسة زخرفية خفيفة.',
  'noto-naskh-arabic': 'نسخ واضح ومتوازن.',
  fustat: 'حديث بدفء الكتابة اليدوية.',
  'reem-kufi': 'كوفي هندسي بطابع مجلات الأزياء.',
  kufam: 'كوفي عريض بحضور قوي.',
  changa: 'كوفي عصري مضغوط.',
  alexandria: 'حديث وواضح بخطوط هندسية.',
  zain: 'عصري ناعم وبحجم مريح.',
  lemonada: 'دائري ودافئ ومبهج.',
  marhey: 'مرح وحيوي، يليق بجانب الرسومات.',
  'baloo-bhaijaan-2': 'دائري وودود.',
  'aref-ruqaa': 'خط الرقعة، كأنه مكتوب باليد.',
  ruwudu: 'مستوحى من الرقعة، مرتب وأنيق.',
  rubik: 'عصري بزوايا ناعمة، والأقرب لنصوص ZA.',
  tajawal: 'خفيف وأنيق، ومحبوب في متاجر الأزياء.',
  almarai: 'نظيف وواضح جدًا.',
  'ibm-plex-sans-arabic': 'متوازن ومنظم، وهو خط لوحة التحكم نفسها.',
  cairo: 'عصري ومألوف وسهل القراءة.',
  'readex-pro': 'عريض ومريح للقراءة على الهاتف.',
  'noto-sans-arabic': 'محايد وواضح.',
  'noto-kufi-arabic': 'كوفي واضح للنصوص.',
  vazirmatn: 'بسيط ومتوازن.',
  beiruti: 'عصري مضغوط بملمس أنيق.',
  'playpen-sans-arabic': 'كتابة يد عفوية كأنها بقلم فلوماستر.',
};

const ROLES_EN: Record<StoreFontRole, RoleCopy> = {
  display: {
    title: 'Headings',
    hint: "Section headings, the book's pages and the characters' names. Beside Fraunces.",
  },
  body: {
    title: 'Text and buttons',
    hint: 'Paragraphs, buttons, product names, prices and menus. Beside Nunito Sans.',
  },
  script: {
    title: 'Handwritten touches',
    hint: 'The small handwritten lines above headings, the stickers and the quotes. Beside Caveat.',
  },
};

const ROLES_AR: Record<StoreFontRole, RoleCopy> = {
  display: {
    title: 'العناوين',
    hint: 'عناوين الأقسام وصفحات الكتاب وأسماء الشخصيات. بجانب خط Fraunces.',
  },
  body: {
    title: 'النصوص والأزرار',
    hint: 'الفقرات والأزرار وأسماء المنتجات والأسعار والقوائم. بجانب خط Nunito Sans.',
  },
  script: {
    title: 'اللمسات اليدوية',
    hint: 'السطور الصغيرة المكتوبة بخط اليد فوق العناوين، والملصقات والاقتباسات. بجانب خط Caveat.',
  },
};

export const storeFontsMessages = defineMessages(
  {
    title: 'Store fonts',
    description:
      "Choose the Arabic fonts for the store's Arabic text. ZA's English fonts stay as they are.",
    howItWorks:
      "Each use has an English font that is part of the ZA identity, and an Arabic partner you choose here. Every Arabic font on the list was picked to sit well beside ZA's fonts. After you save, the store switches to the new fonts within about a minute.",
    lastSaved: (date: string) => `Last saved ${date}`,
    usingRecommended: 'Using the recommended fonts — nothing saved yet.',
    viewStore: 'View the store',
    save: 'Save fonts',
    saved: 'Store fonts saved',
    savedHint: 'The store shows them within about a minute.',
    couldNotSave: "Couldn't save the fonts",
    couldNotLoad: "Couldn't load the store fonts",
    unsavedChanges: 'You have unsaved changes.',
    discardChanges: 'Discard changes',
    previewTitle: 'Preview',
    previewHint:
      "A section of the store, in the fonts chosen below. Latin letters stay in ZA's English fonts.",
    sampleLabel: 'Try your own text',
    sampleHint: 'Shown in every font below, instead of the sample.',
    recommended: 'Recommended',
    useRecommended: 'Use the recommended font',
    recommendedBack: 'The recommended font is back — save to keep it.',
    roles: ROLES_EN,
    fonts: FONTS_EN,
  },
  {
    title: 'خطوط المتجر',
    description:
      'اختر الخطوط العربية لكتابات المتجر. خطوط ZA الإنجليزية تبقى كما هي.',
    howItWorks:
      'لكل استخدام خط إنجليزي من هوية ZA، ومعه خط عربي تختاره من هنا. كل الخطوط العربية في القائمة مختارة لتتناسب مع خطوط ZA. بعد الحفظ يستخدم المتجر الخطوط الجديدة خلال دقيقة تقريبًا.',
    lastSaved: (date: string) => `آخر حفظ ${date}`,
    usingRecommended: 'الخطوط المقترحة مستخدمة — لم يُحفظ أي اختيار بعد.',
    viewStore: 'عرض المتجر',
    save: 'حفظ الخطوط',
    saved: 'تم حفظ خطوط المتجر',
    savedHint: 'تظهر في المتجر خلال دقيقة تقريبًا.',
    couldNotSave: 'تعذّر حفظ الخطوط',
    couldNotLoad: 'تعذّر تحميل خطوط المتجر',
    unsavedChanges: 'لديك تغييرات غير محفوظة.',
    discardChanges: 'تجاهل التغييرات',
    previewTitle: 'معاينة',
    previewHint:
      'قسم من المتجر بالخطوط المختارة أدناه. الحروف الإنجليزية تبقى بخطوط ZA الإنجليزية.',
    sampleLabel: 'جرّب نصك',
    sampleHint: 'يظهر بكل الخطوط أدناه بدل النص التجريبي.',
    recommended: 'مقترح',
    useRecommended: 'استخدام الخط المقترح',
    recommendedBack: 'رجع الخط المقترح — احفظ لتثبيته.',
    roles: ROLES_AR,
    fonts: FONTS_AR,
  },
);
