import { defineMessages } from '@/lib/i18n';

export const customerMessages = defineMessages(
  {
    title: 'Customers',
    description: 'Everyone who has signed up on the store, newest first.',
    total: (count: string) => `Accounts: ${count}`,
    searchLabel: 'Search customers',
    searchPlaceholder: 'Name, email or phone number',
    orders: 'Orders',
    joined: 'Signed up',
    noCustomers: 'No customers yet',
    noCustomersDescription:
      'When someone creates an account on the store, they show up here.',
    noMatches: (search: string) => `No customer matches “${search}”`,
    noMatchesDescription:
      'Try part of the name, the email or the phone number.',
    allCustomers: 'All customers',
    signedUpOn: (date: string) => `Signed up on ${date}`,
    marketingOptIn: 'Marketing opt-in',
    orderHistory: 'Order history',
    notFound: 'Customer not found',
    notFoundDescription:
      'The account may have been removed, or the link is wrong.',
  },
  {
    title: 'العملاء',
    description: 'كل من أنشأ حسابًا في المتجر، الأحدث أولًا.',
    total: (count: string) => `عدد الحسابات: ${count}`,
    searchLabel: 'البحث في العملاء',
    searchPlaceholder: 'الاسم أو البريد أو رقم الهاتف',
    orders: 'الطلبات',
    joined: 'تاريخ التسجيل',
    noCustomers: 'لا يوجد عملاء بعد',
    noCustomersDescription: 'عندما ينشئ أحد حسابًا في المتجر يظهر هنا.',
    noMatches: (search: string) => `لا يوجد عميل يطابق «${search}»`,
    noMatchesDescription: 'جرّب جزءًا من الاسم أو البريد أو رقم الهاتف.',
    allCustomers: 'كل العملاء',
    signedUpOn: (date: string) => `سجّل في ${date}`,
    marketingOptIn: 'يقبل الرسائل التسويقية',
    orderHistory: 'سجل الطلبات',
    notFound: 'العميل غير موجود',
    notFoundDescription: 'ربما حُذف الحساب، أو أن الرابط غير صحيح.',
  },
);
