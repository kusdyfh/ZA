import type { UiStrings } from '@za/ui';

/** Arabic for the words the shared @za/ui components say on their own. */
export const ARABIC_UI_STRINGS: UiStrings = {
  loading: 'جارٍ التحميل',
  close: 'إغلاق',
  closeDialog: 'إغلاق النافذة',
  dismissNotification: 'إخفاء الإشعار',
  breadcrumb: 'مسار التنقل',
  rowsPerPage: 'عدد الصفوف',
  previousPage: 'الصفحة السابقة',
  nextPage: 'الصفحة التالية',
  pageOf: (page, total) => `صفحة ${page} من ${total}`,
  nothingHereYet: 'لا يوجد شيء هنا بعد',
  errorTitle: 'حدث خطأ ما',
  errorDescription: 'أعد المحاولة، أو عُد لاحقًا.',
  accessDeniedTitle: 'لا تملك صلاحية الوصول',
  accessDeniedDescription:
    'ليست لديك صلاحية لعرض هذه الصفحة — اطلب من المسؤول منحك الصلاحية.',
  quantity: 'الكمية',
  decreaseQuantity: 'إنقاص الكمية',
  increaseQuantity: 'زيادة الكمية',
  switchToLightMode: 'التبديل إلى الوضع الفاتح',
  switchToDarkMode: 'التبديل إلى الوضع الداكن',
};
