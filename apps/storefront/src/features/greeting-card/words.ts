/** The card's own few words on the page, in the language of the section it is in. */
export interface CardWords {
  name: string;
  free: string;
  /** Read aloud when it has landed in the box. */
  arrived: string;
  write: string;
  change: string;
  /** Opens it, for whoever can't see that it is a card. */
  open: string;
  title: string;
  hint: string;
  keep: string;
  done: string;
  backToStore: string;
  yourWords: string;
  placeholder: string;
  writeHint: string;
  left: (letters: number) => string;
  save: string;
  cancel: string;
  close: string;
  says: string;
}

const ENGLISH: CardWords = {
  name: 'A card from ZA',
  free: 'Free',
  arrived: 'A greeting card from ZA is in your box, free of charge.',
  write: 'Write on it',
  change: 'Change the words',
  open: 'See the greeting card, or write on it',
  title: 'The card in your box',
  hint: 'It comes free with every order. Leave it as it is, or write anything you like on it.',
  keep: 'Leave it as it is',
  done: 'Done',
  backToStore: "Back to ZA's words",
  yourWords: 'Your words',
  placeholder: 'Write here',
  writeHint: 'Your words arrive on the card, inside your box.',
  left: (letters) => `Letters left: ${letters}`,
  save: 'Put it on the card',
  cancel: 'Back',
  close: 'Close',
  says: 'Your free greeting card will say',
};

const ARABIC: CardWords = {
  name: 'بطاقة هدية من ZA',
  free: 'مجانًا',
  arrived: 'وصلت إلى صندوقكِ بطاقة هدية من ZA، مجانًا.',
  write: 'اكتبي عليها',
  change: 'غيّري الكلام',
  open: 'شاهدي بطاقة الهدية أو اكتبي عليها',
  title: 'البطاقة التي في صندوقكِ',
  hint: 'هدية مجانية مع كل طلب. اتركيها كما هي، أو اكتبي عليها ما تريدين.',
  keep: 'أتركها كما هي',
  done: 'تمام',
  backToStore: 'أعيدي كلام ZA',
  yourWords: 'كلامكِ',
  placeholder: 'اكتبي هنا',
  writeHint: 'يصل كلامكِ مكتوبًا على البطاقة داخل صندوقكِ.',
  left: (letters) => `الأحرف الباقية: ${letters}`,
  save: 'ثبّتي الكلام',
  cancel: 'رجوع',
  close: 'إغلاق',
  says: 'المكتوب على بطاقة الهدية المجانية',
};

export function cardWords(isArabic: boolean): CardWords {
  return isArabic ? ARABIC : ENGLISH;
}
