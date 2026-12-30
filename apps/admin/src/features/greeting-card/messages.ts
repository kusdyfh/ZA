import { defineMessages } from '@/lib/i18n';

/** Dashboard copy about the free greeting card in the box. */
export const greetingCardMessages = defineMessages(
  {
    // On the homepage texts page.
    preview: 'The card with these words',

    // On the order page.
    title: 'Greeting card',
    ownWords: 'The customer wrote her own words for the card in the box:',
    printCard: 'Print the card',

    // The print page.
    cardFor: 'Greeting card for order',
    printDescription:
      'The card with what the customer wrote, ready to print and put in her box.',
    storeWords:
      "The customer wrote nothing of her own, so this is the card with the store's words.",
    printTip:
      'The card is 10 × 15 cm, the size of a photo. In the print window choose that paper and no margins, or "Save as PDF" to send it to a print shop.',
    backToOrder: 'Back to order',
    print: 'Print',
    orderNotFound: 'Order not found',
    orderNotFoundDescription: 'It may have been removed, or the link is wrong.',
  },
  {
    preview: 'البطاقة بهذا الكلام',

    title: 'بطاقة الهدية',
    ownWords: 'كتبت الزبونة كلامها الخاص على بطاقة الصندوق:',
    printCard: 'طباعة البطاقة',

    cardFor: 'بطاقة الهدية للطلب',
    printDescription:
      'البطاقة بما كتبته الزبونة، جاهزة للطباعة والوضع في صندوقها.',
    storeWords: 'لم تكتب الزبونة شيئًا، فهذه البطاقة بكلام المتجر.',
    printTip:
      'مقاس البطاقة 10 × 15 سم، كمقاس الصور. في نافذة الطباعة يُختار هذا الورق وبدون هوامش، أو «حفظ بصيغة PDF» لإرسالها إلى المطبعة.',
    backToOrder: 'الرجوع إلى الطلب',
    print: 'طباعة',
    orderNotFound: 'الطلب غير موجود',
    orderNotFoundDescription: 'ربما حُذف، أو أن الرابط غير صحيح.',
  },
);
