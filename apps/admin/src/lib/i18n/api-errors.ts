import { ApiError } from '../api/client';
import type { Locale } from './config';

/**
 * Arabic for the API's error codes (apps/api/src/modules/*\/domain/errors
 * plus the HTTP-level codes from the exception filter). The API always
 * answers in English; a code missing here falls back to its own message,
 * which is still better than a vague "something went wrong".
 */
const ARABIC_API_ERRORS: Record<string, string> = {
  // HTTP level
  VALIDATION_ERROR: 'بعض البيانات المُدخلة غير صحيحة. راجعها وحاول مجددًا.',
  VALIDATION_FAILED: 'بعض البيانات المُدخلة غير صحيحة. راجعها وحاول مجددًا.',
  BAD_REQUEST: 'الطلب غير صالح. راجع البيانات وحاول مجددًا.',
  UNAUTHORIZED: 'انتهت جلستك. سجّل الدخول من جديد.',
  FORBIDDEN: 'ليست لديك صلاحية لتنفيذ هذا الإجراء.',
  PERMISSION_DENIED: 'ليست لديك صلاحية لتنفيذ هذا الإجراء.',
  NOT_FOUND: 'العنصر المطلوب غير موجود، ربما حُذف.',
  CONFLICT: 'تعارض هذا التغيير مع بيانات موجودة.',
  TOO_MANY_REQUESTS:
    'محاولات كثيرة خلال وقت قصير. انتظر دقيقة ثم أعد المحاولة.',
  THROTTLED: 'محاولات كثيرة خلال وقت قصير. انتظر دقيقة ثم أعد المحاولة.',
  RATE_LIMITED: 'طلبات كثيرة خلال وقت قصير. انتظر قليلًا ثم أعد المحاولة.',
  INTERNAL_SERVER_ERROR: 'حدث خطأ في الخادم. أعد المحاولة بعد قليل.',
  NETWORK_ERROR: 'تعذّر الاتصال بالخادم. تحقّق من الاتصال وأعد المحاولة.',

  // Sign-in
  INVALID_CREDENTIALS: 'البريد الإلكتروني أو كلمة المرور غير صحيحة.',
  INVALID_REFRESH_TOKEN: 'انتهت جلستك. سجّل الدخول من جديد.',
  REFRESH_TOKEN_REUSED: 'انتهت جلستك لأسباب أمنية. سجّل الدخول من جديد.',
  SESSION_NOT_FOUND: 'انتهت جلستك. سجّل الدخول من جديد.',
  INVALID_PASSWORD_RESET_TOKEN:
    'رابط إعادة تعيين كلمة المرور غير صالح أو منتهي الصلاحية.',
  TOO_MANY_LOGIN_ATTEMPTS:
    'أُوقف الدخول إلى هذا الحساب مؤقتًا بسبب محاولات فاشلة متكررة. أعد المحاولة بعد 15 دقيقة على الأكثر.',

  // Two-step verification
  INVALID_TWO_FACTOR_CODE:
    'رمز التحقق غير صحيح أو استُخدم من قبل. أدخل الرمز الحالي من تطبيق المصادقة.',
  INVALID_TWO_FACTOR_CHALLENGE: 'انتهت مهلة التحقق. سجّل الدخول من جديد.',
  TWO_FACTOR_ALREADY_ENABLED: 'التحقق بخطوتين مفعّل مسبقًا لهذا الحساب.',
  TWO_FACTOR_SETUP_NOT_STARTED: 'ابدأ إعداد التحقق بخطوتين أولًا.',
  TWO_FACTOR_NOT_ENABLED: 'التحقق بخطوتين غير مفعّل لهذا الحساب.',
  TWO_FACTOR_PASSWORD_REJECTED: 'كلمة المرور غير صحيحة.',
  OWN_TWO_FACTOR_RESET_NOT_ALLOWED:
    'لا يمكنك إعادة ضبط التحقق بخطوتين لحسابك من هنا. أوقفه من صفحة الأمان في الإعدادات.',

  // Catalog
  INVALID_NAME: 'الاسم غير صالح.',
  INVALID_SLUG:
    'الرابط المختصر غير صالح. استخدم أحرفًا إنجليزية صغيرة وأرقامًا وشرطات فقط.',
  SLUG_ALREADY_IN_USE: 'هذا الرابط المختصر مستخدم مسبقًا. اختر رابطًا آخر.',
  SKU_ALREADY_IN_USE: 'رمز المنتج (SKU) مستخدم مسبقًا لمنتج آخر.',
  INVALID_MONEY_AMOUNT: 'المبلغ غير صالح.',
  CURRENCY_MISMATCH: 'العملة لا تطابق عملة المنتج.',
  DISCOUNT_PRICE_NOT_LOWER_THAN_PRICE:
    'يجب أن يكون سعر الخصم أقل من السعر الأصلي.',
  DISCOUNT_PRICE_NOT_POSITIVE: 'يجب أن يكون سعر الخصم أكبر من صفر.',
  PRICE_OVERRIDE_NOT_POSITIVE: 'يجب أن يكون السعر الخاص أكبر من صفر.',
  INVALID_DATE_RANGE: 'تاريخ النهاية يجب أن يأتي بعد تاريخ البداية.',
  CATEGORY_DEPTH_EXCEEDED: 'لا يمكن إضافة مستوى آخر من التصنيفات الفرعية هنا.',
  CATEGORY_CYCLE: 'لا يمكن جعل التصنيف فرعيًا لنفسه أو لأحد تصنيفاته الفرعية.',
  CATEGORY_NOT_EMPTY:
    'لا يمكن حذف التصنيف لأنه يحتوي على منتجات أو تصنيفات فرعية.',
  PRODUCT_NOT_READY_FOR_ACTIVE:
    'لا يمكن نشر المنتج بعد: يحتاج إلى خيار واحد على الأقل وصورة غلاف.',
  PRODUCT_NOT_FOUND: 'المنتج غير موجود، ربما حُذف.',
  ARCHIVED_PRODUCT_NOT_ADDABLE: 'لا يمكن إضافة منتج مؤرشف.',
  CATEGORY_NOT_FOUND: 'التصنيف غير موجود، ربما حُذف.',
  BRAND_NOT_FOUND: 'العلامة التجارية غير موجودة، ربما حُذفت.',
  TAG_NOT_FOUND: 'الوسم غير موجود، ربما حُذف.',
  COLLECTION_NOT_FOUND: 'المجموعة غير موجودة، ربما حُذفت.',
  INVALID_HEX_COLOR: 'رمز اللون غير صالح. استخدم صيغة مثل ‎#FF5733.',
  COLOR_NAME_ALREADY_IN_USE: 'يوجد لون بهذا الاسم مسبقًا.',
  SIZE_LABEL_ALREADY_IN_USE: 'يوجد مقاس بهذا الاسم مسبقًا.',
  COLOR_IN_USE:
    'هذا اللون مستخدم في منتجات محفوظة فلا يمكن حذفه. أزل علامته من تلك المنتجات واحفظها ثم احذفه، أو عدّل اسمه ودرجته بدلًا من ذلك.',
  SIZE_IN_USE:
    'هذا المقاس مستخدم في منتجات محفوظة فلا يمكن حذفه. أزل علامته من تلك المنتجات واحفظها ثم احذفه، أو عدّل اسمه بدلًا من ذلك.',
  ZONE_GOVERNORATES_REQUIRED: 'اختر محافظة واحدة على الأقل لهذه المنطقة.',
  COLOR_NOT_FOUND: 'اللون غير موجود، ربما حُذف.',
  SIZE_NOT_FOUND: 'المقاس غير موجود، ربما حُذف.',
  PRODUCT_VARIANT_NOT_FOUND: 'خيار المنتج غير موجود، ربما حُذف.',
  VARIANT_BARCODE_ALREADY_IN_USE: 'هذا الباركود مستخدم مسبقًا لخيار آخر.',
  DUPLICATE_VARIANT_ATTRIBUTES: 'يوجد خيار آخر بنفس اللون والمقاس.',
  MULTIPLE_COVER_IMAGES: 'يمكن أن تكون للمنتج صورة غلاف واحدة فقط.',
  COVER_IMAGE_MUST_BE_IMAGE: 'صورة الغلاف يجب أن تكون صورة، وليست فيديو.',
  IMAGE_ALT_TEXT_REQUIRED: 'أضف وصفًا نصيًا للصورة.',
  SELF_PRODUCT_RELATION: 'لا يمكن ربط المنتج بنفسه.',
  LAST_VARIANT_OF_ACTIVE_PRODUCT:
    'لا يمكن حذف آخر خيار لمنتج منشور. أرشف المنتج أولًا.',
  LAST_COVER_IMAGE_OF_ACTIVE_PRODUCT:
    'لا يمكن حذف صورة الغلاف الوحيدة لمنتج منشور. أضف صورة غلاف أخرى أولًا.',
  VARIANT_SET_INVALID: 'خيارات المنتج غير صالحة. راجع الألوان والمقاسات.',
  MEDIA_COLOR_NOT_ON_PRODUCT: 'هذا اللون غير موجود في خيارات المنتج.',

  // Customers, reviews
  INVALID_EMAIL: 'البريد الإلكتروني غير صالح.',
  WEAK_PASSWORD:
    'كلمة المرور ضعيفة. استخدم 10 أحرف على الأقل، وتجنّب كلمات المرور الشائعة.',
  EMAIL_ALREADY_IN_USE: 'هذا البريد الإلكتروني مستخدم مسبقًا.',
  CUSTOMER_NOT_FOUND: 'العميل غير موجود.',
  REVIEW_NOT_FOUND: 'التقييم غير موجود، ربما حُذف.',
  REVIEW_ALREADY_MODERATED: 'تمت مراجعة هذا التقييم مسبقًا.',
  CMS_PAGE_NOT_FOUND: 'الصفحة غير موجودة.',
  HOMEPAGE_TEXT_TOO_LONG: 'بعض النصوص أطول من المسموح. اختصرها ثم احفظ.',
  BRAND_STORY_INVALID:
    'بعض صفحات القصة تحتاج تصحيحًا: كل صفحة تحتاج عنوانًا أو نصًا، والنصوص ضمن الطول المسموح.',
  DOLL_SETTINGS_INVALID:
    'رقم الخصم غير صحيح، أو أن بعض النصوص أطول من المسموح. راجعها ثم احفظ.',
  CUSTOMER_HAS_NO_PHONE:
    'لا يوجد رقم هاتف في حساب هذا العميل، لذلك لا يمكن إرسال رابط الاستعادة إليه.',
  STORE_CONTACT_INVALID:
    'بعض بيانات التواصل غير صحيحة. راجع البريد والأرقام وروابط الحسابات ثم احفظ.',
  INSTAGRAM_LINK_INVALID:
    'هذا ليس رابط منشور على إنستغرام. افتح المنشور واختر «نسخ الرابط» ثم الصقه هنا.',
  INSTAGRAM_PICTURE_INVALID: 'اختر صورة بصيغة JPEG أو PNG أو WEBP أو GIF.',
  INSTAGRAM_POST_NOT_FOUND: 'المنشور غير موجود.',
  COLLABORATION_NOT_FOUND: 'هذا الطلب لم يعد موجودًا، ربما حُذف.',

  // Staff and roles
  INVALID_ADMIN_USER_NAME: 'اسم الموظف غير صالح.',
  ADMIN_USER_NOT_FOUND: 'الموظف غير موجود، ربما حُذف.',
  ROLE_NOT_FOUND: 'الدور غير موجود.',
  PERMISSION_NOT_FOUND: 'الصلاحية غير موجودة.',
  LAST_SUPER_ADMIN: 'لا يمكن إزالة آخر مدير عام في النظام.',

  // Inventory
  WAREHOUSE_CODE_ALREADY_IN_USE: 'رمز المستودع مستخدم مسبقًا.',
  WAREHOUSE_NOT_FOUND:
    'المستودع غير موجود. أنشئ مستودعًا أولًا من تبويب المستودعات.',
  VARIANT_STOCK_NOT_FOUND: 'لا يوجد مخزون مسجّل لهذا الخيار في هذا المستودع.',
  STOCK_RESERVATION_NOT_FOUND: 'الحجز غير موجود.',
  INVALID_QUANTITY: 'الكمية غير صالحة.',
  INVALID_ADJUSTMENT_QUANTITY: 'كمية التعديل غير صالحة.',
  INSUFFICIENT_STOCK: 'المخزون المتوفر غير كافٍ.',
  NEGATIVE_STOCK: 'لا يمكن أن يصبح المخزون أقل من صفر.',
  RESERVATION_NOT_CONFIRMABLE: 'لا يمكن تأكيد هذا الحجز.',
  RESERVATION_NOT_RELEASABLE: 'لا يمكن إلغاء هذا الحجز.',
  STOCK_LEVELS_INVALID: 'كميات المخزون غير صالحة.',

  // Orders and payments
  ORDER_NOT_FOUND: 'الطلب غير موجود.',
  ILLEGAL_ORDER_STATUS_TRANSITION:
    'لا يمكن نقل الطلب إلى هذه الحالة من حالته الحالية.',
  CANCEL_REASON_REQUIRED: 'اكتب سبب الإلغاء.',
  EMPTY_ORDER_NOTE: 'لا يمكن حفظ ملاحظة فارغة.',
  INVALID_CONTACT_INFO: 'بيانات التواصل غير صالحة.',
  INVALID_SHIPPING_ADDRESS: 'عنوان التوصيل غير صالح.',
  UNSUPPORTED_PAYMENT_METHOD: 'طريقة الدفع غير مدعومة.',
  ORDER_NOT_REFUNDABLE: 'لا يمكن استرداد مبلغ لهذا الطلب.',
  REFUND_AMOUNT_EXCEEDS_ORDER_TOTAL:
    'مبلغ الاسترداد أكبر من المبلغ المتبقي للطلب.',
  INVALID_REFUND_REASON: 'اكتب سبب الاسترداد.',
  PAYMENT_SESSION_NOT_FOUND: 'جلسة الدفع غير موجودة.',
  PAYMENT_SESSION_NOT_PENDING: 'جلسة الدفع لم تعد قيد الانتظار.',

  // Shipping
  UNSUPPORTED_DELIVERY_REGION: 'لا نوصّل إلى هذه المنطقة.',
  SHIPPING_RATE_NOT_FOUND: 'سعر الشحن غير موجود.',
  SHIPPING_ZONE_NOT_FOUND: 'منطقة الشحن غير موجودة.',
  SHIPPING_METHOD_NOT_FOUND: 'طريقة الشحن غير موجودة.',
  SHIPMENT_NOT_FOUND: 'الشحنة غير موجودة.',
  ILLEGAL_SHIPMENT_STATUS_TRANSITION:
    'لا يمكن نقل الشحنة إلى هذه الحالة من حالتها الحالية.',
  TRACKING_NUMBER_REQUIRED: 'أدخل رقم التتبّع.',
};

const FALLBACK: Record<Locale, string> = {
  en: 'Something went wrong.',
  ar: 'حدث خطأ ما. أعد المحاولة.',
};

/** What to tell staff when a request fails, in their language. */
export function describeApiError(error: unknown, locale: Locale): string {
  if (!(error instanceof ApiError)) return FALLBACK[locale];
  if (locale === 'en') return error.message;
  return ARABIC_API_ERRORS[error.code] ?? error.message;
}
