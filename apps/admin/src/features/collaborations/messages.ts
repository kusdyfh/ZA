import type { CollaborationStatus } from '@za/shared';
import { arabicPlural, defineMessages, englishPlural } from '@/lib/i18n';

const STATUS_EN: Record<CollaborationStatus, string> = {
  NEW: 'New',
  CONTACTED: 'Contacted',
  AGREED: 'Agreed',
  DECLINED: 'Not a fit',
};

const STATUS_AR: Record<CollaborationStatus, string> = {
  NEW: 'جديد',
  CONTACTED: 'تم التواصل',
  AGREED: 'تم الاتفاق',
  DECLINED: 'غير مناسب',
};

/** An @username inside an Arabic sentence, with a mark that keeps the @ before it. */
const inArabic = (account: string) => `\u200e${account}`;

export const collaborationMessages = defineMessages(
  {
    title: 'Collaborations',
    description:
      'Public figures and creators who left their email on the store, to be contacted about advertising.',
    couldNotLoad: 'Couldn’t load the requests',
    newRequests: (count: number) =>
      englishPlural(
        count,
        'new collaboration request',
        'new collaboration requests',
      ),

    linkTitle: 'Invitation link',
    linkHint:
      'Send it to anyone you want to invite: it opens the same form on a page of its own.',
    copyLink: 'Copy link',
    linkCopied: 'Link copied',
    editTexts: 'Edit the invitation’s texts',

    all: 'All',
    status: STATUS_EN,
    searchLabel: 'Search the requests',
    searchPlaceholder: 'Username or email',
    orderLabel: 'Order',
    newestFirst: 'Newest first',
    mostFollowersFirst: 'Most followers first',

    noRequests: 'No requests yet',
    noRequestsHint:
      'They appear here when someone fills in the form on the homepage, or through the invitation link.',
    noMatches: 'No requests match',
    noMatchesHint: 'Try another word or another status.',

    opens: (network: string) => `(opens ${network})`,
    followers: (range: string) => `${range} followers`,
    writeEmail: 'Write an email',
    copyEmail: 'Copy email',
    emailCopied: 'Email copied',
    couldNotCopy: 'Couldn’t copy. Select it and copy it by hand.',
    emailSubject: 'Working together with ZA Store',
    emailBody: (account: string) =>
      `Hello,\n\nWe received your request on ZA Store with your account ${account}, and we'd be happy to talk with you about advertising together.\n\n`,

    statusOf: (account: string) => `Status of ${account}`,
    statusChanged: (status: string) => `Moved to “${status}”`,
    note: 'Note',
    addNote: 'Add a note',
    editNote: 'Edit note',
    noteHint: 'For staff only.',
    deleteOf: (account: string) => `Delete the request of ${account}`,
    deleteTitle: 'Delete this request?',
    deleteConfirm: (account: string) =>
      `The request of ${account} is deleted for good, with its email and note.`,
  },
  {
    title: 'طلبات التعاون',
    description:
      'مشاهير وصنّاع محتوى تركوا بريدهم في المتجر للتواصل معهم بخصوص الإعلان.',
    couldNotLoad: 'تعذّر تحميل الطلبات',
    newRequests: (count: number) =>
      arabicPlural(count, {
        one: 'طلب تعاون جديد',
        two: 'طلبا تعاون جديدان',
        few: '{count} طلبات تعاون جديدة',
        many: '{count} طلب تعاون جديدًا',
        other: '{count} طلب تعاون جديد',
      }),

    linkTitle: 'رابط الدعوة',
    linkHint:
      'أرسله إلى أي شخص تريد دعوته، فتفتح له الاستمارة نفسها في صفحة مستقلة.',
    copyLink: 'نسخ الرابط',
    linkCopied: 'نُسخ الرابط',
    editTexts: 'تعديل نصوص الدعوة',

    all: 'الكل',
    status: STATUS_AR,
    searchLabel: 'البحث في الطلبات',
    searchPlaceholder: 'اسم المستخدم أو البريد',
    orderLabel: 'الترتيب',
    newestFirst: 'الأحدث أولًا',
    mostFollowersFirst: 'الأكثر متابعين أولًا',

    noRequests: 'لا توجد طلبات بعد',
    noRequestsHint:
      'تظهر هنا عندما تُملأ الاستمارة في الصفحة الرئيسية أو من رابط الدعوة.',
    noMatches: 'لا توجد طلبات مطابقة',
    noMatchesHint: 'جرّب كلمة أخرى أو حالة أخرى.',

    opens: (network: string) => `(يفتح ${network})`,
    followers: (range: string) => `${range} متابع`,
    writeEmail: 'مراسلة بالبريد',
    copyEmail: 'نسخ البريد',
    emailCopied: 'نُسخ البريد',
    couldNotCopy: 'تعذّر النسخ. حدّد النص وانسخه يدويًا.',
    emailSubject: 'تعاون إعلاني مع ZA Store',
    emailBody: (account: string) =>
      `مرحبًا،\n\nوصلنا طلبك في متجر ZA Store بحسابك ${inArabic(account)}، ويسعدنا أن نتحدث معك عن تعاون إعلاني بيننا.\n\n`,

    statusOf: (account: string) => `حالة طلب ${account}`,
    statusChanged: (status: string) => `نُقل إلى «${status}»`,
    note: 'ملاحظة',
    addNote: 'إضافة ملاحظة',
    editNote: 'تعديل الملاحظة',
    noteHint: 'تظهر للموظفين فقط.',
    deleteOf: (account: string) => `حذف طلب ${account}`,
    deleteTitle: 'حذف هذا الطلب؟',
    deleteConfirm: (account: string) =>
      `سيُحذف طلب ${inArabic(account)} نهائيًا، مع البريد والملاحظة.`,
  },
);
