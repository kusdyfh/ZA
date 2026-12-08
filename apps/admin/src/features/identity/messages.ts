import { defineMessages, labelMap } from '@/lib/i18n/define-messages';

/** Arabic names for the platform's fixed roles and permissions, by key. */
export const identityMessages = defineMessages(
  {
    roleName: labelMap({}),
    roleDescription: labelMap({}),
    permission: labelMap({}),
  },
  {
    roleName: {
      SUPER_ADMIN: 'مدير عام',
      MANAGER: 'مدير',
      WAREHOUSE: 'المستودع',
      SALES: 'المبيعات',
      CUSTOMER_SUPPORT: 'خدمة العملاء',
    },
    roleDescription: {
      SUPER_ADMIN:
        'صلاحيات كاملة على كل الأقسام، بما فيها الموظفون والإعدادات.',
      MANAGER: 'يدير المنتجات والعمليات اليومية.',
      WAREHOUSE: 'مسؤول عن المخزون الفعلي والتغليف وحالة الشحن.',
      SALES: 'مسؤول عن المبيعات والتعامل مع العملاء.',
      CUSTOMER_SUPPORT: 'مسؤول عن خدمة العملاء بعد الشراء.',
    },
    permission: {
      'products.view': 'عرض المنتجات والتصنيفات والمجموعات',
      'products.manage':
        'إضافة المنتجات والتصنيفات والمجموعات وتعديلها وأرشفتها',
      'inventory.view': 'عرض كميات المخزون وسجل الحركات',
      'inventory.adjust': 'استلام المخزون وتعديله يدويًا',
      'orders.view': 'عرض الطلبات وسجل حالاتها',
      'orders.fulfill': 'تحديث حالة الطلب (التجهيز، التغليف، الشحن)',
      'orders.refund': 'إلغاء الطلبات واسترداد المبالغ',
      'orders.notes': 'إضافة ملاحظات على الطلب',
      'customers.view': 'عرض بيانات العملاء وسجل طلباتهم',
      'coupons.view': 'عرض كوبونات الخصم',
      'coupons.manage': 'إدارة كوبونات الخصم',
      'reviews.moderate': 'قبول تقييمات العملاء أو رفضها',
      'content.manage': 'إدارة الصفحة الرئيسية والبانرات والصفحات الثابتة',
      'analytics.view': 'عرض لوحة الإحصائيات',
      'users.manage': 'إنشاء حسابات الموظفين وتعيين أدوارهم',
      'settings.manage': 'تعديل إعدادات المتجر',
      'audit_log.view': 'عرض سجل العمليات',
    },
  },
);
