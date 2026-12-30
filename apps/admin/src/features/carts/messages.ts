import { defineMessages } from '@/lib/i18n';

export const cartMessages = defineMessages(
  {
    title: 'Customer carts',
    description:
      'What people have put in their carts and not ordered yet, the latest first. Once ordered, a cart leaves this list.',
    owner: { customers: 'With an account', guests: 'Visitors' },
    guestsHint:
      'These visitors have not signed in, so their names and numbers are not known.',
    guest: 'Visitor without an account',
    searchLabel: 'Search carts by customer',
    searchPlaceholder: 'Name, email or phone number',
    lastActivity: 'Last change:',
    pieces: (count: number) => (count === 1 ? '1 piece' : `${count} pieces`),
    size: (label: string) => `Size ${label}`,
    discount: 'Doll discount',
    total: 'Total',
    noPhone: 'No phone number',
    marketingOptIn: 'Accepts marketing messages',
    remind: 'Remind on WhatsApp',
    remindOf: (name: string) => `Remind ${name} on WhatsApp (opens WhatsApp)`,
    reminder: (name: string, pieces: string, url: string) =>
      `Hello ${name}, this is ZA Store. The pieces you picked are still in your cart:\n${pieces}\n\nYou can finish your order here:\n${url}\n\nIf you have any question, just write to us.`,
    andMore: (count: number) => `and ${count} more`,
    empty: 'No carts with products in them',
    emptyHint: 'When someone puts a product in their cart, it shows up here.',
    noMatches: 'No cart matches',
    noMatchesHint:
      'Try part of the name, the email or the phone number. The customer’s cart may also be empty.',
    couldNotLoad: 'Couldn’t load the carts',
  },
  {
    title: 'سلات العملاء',
    description:
      'المنتجات التي وضعها العملاء في السلة ولم يطلبوها بعد، الأحدث أولًا. عند إتمام الطلب تختفي السلة من هنا.',
    owner: { customers: 'عملاء لديهم حساب', guests: 'زوار بلا حساب' },
    guestsHint: 'هؤلاء الزوار لم يسجلوا الدخول، لذلك لا نعرف أسماءهم وأرقامهم.',
    guest: 'زائر بلا حساب',
    searchLabel: 'البحث في السلات باسم العميل',
    searchPlaceholder: 'الاسم أو البريد أو رقم الهاتف',
    lastActivity: 'آخر تغيير:',
    pieces: (count: number) =>
      count === 1
        ? 'قطعة واحدة'
        : count === 2
          ? 'قطعتان'
          : count <= 10
            ? `${count} قطع`
            : `${count} قطعة`,
    size: (label: string) => `المقاس ${label}`,
    discount: 'خصم الدمية',
    total: 'المجموع',
    noPhone: 'لا يوجد رقم هاتف',
    marketingOptIn: 'يقبل الرسائل التسويقية',
    remind: 'تذكير على واتساب',
    remindOf: (name: string) => `تذكير ${name} على واتساب (يفتح واتساب)`,
    reminder: (name: string, pieces: string, url: string) =>
      `مرحباً ${name}، معك متجر ZA. القطع التي أعجبتك ما زالت في سلتك:\n${pieces}\n\nيمكنك إكمال الطلب من هنا:\n${url}\n\nوإذا كان لديك أي سؤال فنحن بالخدمة.`,
    andMore: (count: number) => `و${count} غيرها`,
    empty: 'لا توجد سلات فيها منتجات',
    emptyHint: 'عندما يضع أحد منتجًا في سلته يظهر هنا.',
    noMatches: 'لا توجد سلة مطابقة',
    noMatchesHint:
      'جرّب جزءًا من الاسم أو البريد أو رقم الهاتف. وربما تكون سلة العميل فارغة.',
    couldNotLoad: 'تعذر تحميل السلات',
  },
);
