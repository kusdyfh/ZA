import { defineMessages } from '@/lib/i18n';

/** Dashboard copy for the Contact & social page. */
export const storeContactMessages = defineMessages(
  {
    title: 'Contact & social',
    description:
      'How customers reach the store: shown in the footer of every page, on the contact page, and as WhatsApp buttons on their orders.',
    howItWorks:
      'Anything you leave empty disappears from the store: no empty line, no dead link. Saved changes appear on the store within a minute.',
    lastSaved: (date: string) => `Last saved ${date}`,
    usingDefaults:
      'Showing what the store shows today (its Instagram and city) — nothing saved yet.',
    viewContactPage: 'View the contact page',
    save: 'Save contacts',
    saved: 'Contacts saved',
    savedHint: 'Open the store to see them in the footer.',
    couldNotSave: "Couldn't save the contacts",
    couldNotLoad: "Couldn't load the contacts",
    fixProblems: 'Some fields need a fix — see the red notes.',
    unsavedChanges: 'You have unsaved changes.',
    discardChanges: 'Discard changes',
    supportTitle: 'Customer support',
    supportHint: 'Each one shows only when it is filled in.',
    email: 'Support email',
    emailHint:
      'In the footer and on the contact page; the contact form writes to it. Leave it empty to hide the form.',
    phone: 'Phone number',
    phoneHint:
      'An Iraqi mobile (0770 123 4567), or any number with its country code (+44…). Customers can tap it to call.',
    whatsapp: 'WhatsApp number',
    whatsappHint:
      'Adds “Chat on WhatsApp” buttons to order pages, order tracking and the contact page. Leave it empty for no WhatsApp buttons.',
    sameAsPhone: 'Use the phone number',
    shownAs: (phone: string) => `Shown as ${phone}`,
    address: 'Address',
    addressHint: 'One short line, such as “Baghdad, Iraq”.',
    invalidEmail: 'That isn’t an email address.',
    invalidPhone:
      'Write an Iraqi mobile (0770 123 4567), or the full number starting with + and its country code.',
    socialsTitle: 'Social accounts',
    socialsHint:
      'Shown as icons in the footer and on the contact page, in this order. Paste the profile’s link, or just the username.',
    noSocials: 'No accounts — the store shows no social icons.',
    network: 'Network',
    link: 'Link or username',
    linkPlaceholder: (example: string) => `${example} or @username`,
    opensProfile: (url: string) => `Opens ${url}`,
    invalidLink: (name: string) => `This isn’t a link or username for ${name}.`,
    emptyLink: 'Paste the link or write the username, or remove this account.',
    duplicate: (name: string) => `${name} is already in the list.`,
    addSocial: 'Add an account',
    allSocialsAdded: 'Every network is in the list.',
    moveUp: (name: string) => `Move ${name} up`,
    moveDown: (name: string) => `Move ${name} down`,
    remove: (name: string) => `Remove ${name}`,
  },
  {
    title: 'التواصل والحسابات',
    description:
      'طرق تواصل العملاء مع المتجر: تظهر أسفل كل صفحة، وفي صفحة «تواصل معنا»، وكأزرار واتساب في طلباتهم.',
    howItWorks:
      'كل ما تتركه فارغًا يختفي من المتجر: لا سطر فارغ ولا رابط معطّل. التغييرات المحفوظة تظهر في المتجر خلال دقيقة.',
    lastSaved: (date: string) => `آخر حفظ ${date}`,
    usingDefaults:
      'يظهر ما يعرضه المتجر حاليًا (حساب إنستغرام والمدينة) — لم يُحفظ شيء بعد.',
    viewContactPage: 'عرض صفحة التواصل',
    save: 'حفظ بيانات التواصل',
    saved: 'تم حفظ بيانات التواصل',
    savedHint: 'افتح المتجر لتراها أسفل الصفحة.',
    couldNotSave: 'تعذّر حفظ بيانات التواصل',
    couldNotLoad: 'تعذّر تحميل بيانات التواصل',
    fixProblems: 'بعض الحقول تحتاج تصحيحًا — انظر الملاحظات الحمراء.',
    unsavedChanges: 'لديك تغييرات غير محفوظة.',
    discardChanges: 'تجاهل التغييرات',
    supportTitle: 'دعم العملاء',
    supportHint: 'كل حقل يظهر في المتجر فقط عندما يُملأ.',
    email: 'بريد الدعم',
    emailHint:
      'يظهر أسفل الصفحات وفي صفحة التواصل، ونموذج التواصل يُرسل إليه. اتركه فارغًا لإخفاء النموذج.',
    phone: 'رقم الهاتف',
    phoneHint:
      'رقم موبايل عراقي (0770 123 4567)، أو أي رقم مع رمز دولته (+44…). يضغط عليه العميل ليتصل.',
    whatsapp: 'رقم واتساب',
    whatsappHint:
      'يضيف أزرار «تواصل عبر واتساب» إلى صفحات الطلبات وتتبع الطلب وصفحة التواصل. اتركه فارغًا فلا تظهر أزرار واتساب.',
    sameAsPhone: 'استخدام رقم الهاتف',
    shownAs: (phone: string) => `يظهر هكذا: ${phone}`,
    address: 'العنوان',
    addressHint: 'سطر قصير واحد، مثل «بغداد، العراق».',
    invalidEmail: 'هذا ليس بريدًا إلكترونيًا صحيحًا.',
    invalidPhone:
      'اكتب رقم موبايل عراقي (0770 123 4567)، أو الرقم كاملًا يبدأ بـ + ورمز الدولة.',
    socialsTitle: 'حسابات التواصل الاجتماعي',
    socialsHint:
      'تظهر كأيقونات أسفل الصفحات وفي صفحة التواصل، بهذا الترتيب. الصق رابط الحساب، أو اكتب اسم المستخدم فقط.',
    noSocials: 'لا توجد حسابات — لا تظهر أيقونات تواصل في المتجر.',
    network: 'المنصة',
    link: 'الرابط أو اسم المستخدم',
    linkPlaceholder: (example: string) => `${example} أو ‎@username`,
    opensProfile: (url: string) => `يفتح ${url}`,
    invalidLink: (name: string) =>
      `هذا ليس رابط حساب أو اسم مستخدم في ${name}.`,
    emptyLink: 'الصق الرابط أو اكتب اسم المستخدم، أو احذف هذا الحساب.',
    duplicate: (name: string) => `${name} موجود في القائمة.`,
    addSocial: 'إضافة حساب',
    allSocialsAdded: 'كل المنصات موجودة في القائمة.',
    moveUp: (name: string) => `تقديم ${name}`,
    moveDown: (name: string) => `تأخير ${name}`,
    remove: (name: string) => `حذف ${name}`,
  },
);
