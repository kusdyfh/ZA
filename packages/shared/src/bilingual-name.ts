const ARABIC = /\p{Script=Arabic}/u;

export function isArabicText(text: string): boolean {
  return ARABIC.test(text);
}

/** Staff write names in both languages («زايرا / Zayra»); the part in the language asked for, or all of it. */
export function nameIn(name: string, isArabic: boolean): string {
  const parts = name.split('/').map((part) => part.trim());
  return (
    parts.find((part) => part !== '' && isArabicText(part) === isArabic) ??
    name.trim()
  );
}
