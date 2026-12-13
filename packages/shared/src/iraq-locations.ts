/**
 * Iraq's 18 governorates and their districts/cities, for the checkout and
 * saved-address forms — delivery is Iraq-only (product decision), so both
 * fields are closed dropdowns instead of free text. District names (not
 * every neighborhood) are used as "cities" since that's the smallest unit
 * with a stable, well-known name nationwide. Source: Wikipedia's
 * "Districts of Iraq" (Halabja's districts are folded into Sulaymaniyah,
 * matching Iraq's standard 18-governorate count rather than the 19 some
 * sources use for Halabja's disputed separate-governorate status).
 */
export interface IraqGovernorate {
  name: string;
  cities: readonly string[];
}

export const IRAQ_GOVERNORATES: readonly IraqGovernorate[] = [
  {
    name: 'Baghdad',
    cities: [
      'Baghdad',
      'Abu Ghraib',
      'Al-Adhamiyah',
      'Al-Karkh',
      'Al-Kadhimiya',
      "Al-Mada'in",
      'Al-Mahmudiya',
      'Al-Rasafa',
      'Sadr City',
      'Al-Tarmia',
    ],
  },
  {
    name: 'Basra',
    cities: [
      'Basra',
      'Abu Al-Khaseeb',
      'Al-Midaina',
      'Al-Qurna',
      'Al-Zubair',
      'Al-Faw',
    ],
  },
  {
    name: 'Nineveh',
    cities: [
      'Mosul',
      "Al-Ba'aj",
      'Al-Hamdaniya',
      'Makhmur',
      'Hatra',
      'Sinjar',
      'Tal Afar',
      'Tel Keppe',
    ],
  },
  {
    name: 'Erbil',
    cities: [
      'Erbil',
      'Dashti Hawler',
      'Koisanjaq',
      'Shaqlawa',
      'Soran',
      'Mergasur',
      'Choman',
      'Taqtaq',
    ],
  },
  {
    name: 'Sulaymaniyah',
    cities: [
      'Sulaymaniyah',
      'Chamchamal',
      'Darbandikhan',
      'Dokan',
      'Kalar',
      'Rania',
      'Sharbazher',
      'Penjwin',
      'Mawat',
      'Qaradagh',
      'Pshdar',
      'Saidsadiq',
      'Sharazoor',
      'Halabja',
      'Sirwan',
      'Khurmal',
      'Byara',
      'Bamo',
    ],
  },
  {
    name: 'Dohuk',
    cities: [
      'Dohuk',
      'Amadiya',
      'Zakho',
      'Sumel',
      'Akre',
      'Bardarash',
      'Shekhan',
    ],
  },
  {
    name: 'Kirkuk',
    cities: ['Kirkuk', 'Al-Hawiga', 'Daquq', 'Al-Dibs'],
  },
  {
    name: 'Anbar',
    cities: [
      'Ramadi',
      'Fallujah',
      'Al-Qaim',
      'Haditha',
      'Hit',
      'Anah',
      'Rawah',
      'Ar-Rutba',
    ],
  },
  {
    name: 'Najaf',
    cities: ['Najaf', 'Kufa', 'Al-Manathera', 'Al-Meshkhab'],
  },
  {
    name: 'Karbala',
    cities: ['Karbala', 'Ain Al-Tamur', 'Al-Hindiya'],
  },
  {
    name: 'Babil',
    cities: ['Hilla', 'Al-Mahawil', 'Al-Musayab', 'Al-Hashimiya'],
  },
  {
    name: 'Wasit',
    cities: [
      'Kut',
      'Al-Aziziyah',
      'Al-Hai',
      "Al-Na'maniya",
      'Al-Suwaira',
      'Badra',
    ],
  },
  {
    name: 'Diyala',
    cities: [
      'Baquba',
      'Al-Khalis',
      'Al-Muqdadiya',
      'Baladrooz',
      'Khanaqin',
      'Kifri',
    ],
  },
  {
    name: 'Saladin',
    cities: [
      'Tikrit',
      'Samarra',
      'Baiji',
      'Balad',
      'Al-Daur',
      'Al-Shirqat',
      'Tuz Khurmatu',
      'Dujail',
    ],
  },
  {
    name: 'Diwaniyah',
    cities: ['Diwaniyah', 'Afaq', 'Al-Shamiya', 'Hamza'],
  },
  {
    name: 'Muthanna',
    cities: ['Samawa', 'Al-Khidhir', 'Al-Rumaitha', 'Al-Salman'],
  },
  {
    name: 'Dhi Qar',
    cities: [
      'Nasiriyah',
      'Al-Chibayish',
      "Al-Rifa'i",
      'Al-Shatra',
      'Suq Al-Shoyokh',
    ],
  },
  {
    name: 'Maysan',
    cities: [
      'Amara',
      'Ali Al-Gharbi',
      'Al-Kahla',
      'Al-Maimouna',
      'Al-Mejar Al-Kabir',
      "Qal'at Saleh",
    ],
  },
] as const;

export const IRAQ_GOVERNORATE_NAMES: readonly string[] = IRAQ_GOVERNORATES.map(
  (g) => g.name,
);

/**
 * Other ways a governorate gets written: its Arabic name, other
 * transliterations, and the capital people often say instead (Nasiriyah for
 * Dhi Qar, Kut for Wasit). The checkout always sends the English name in
 * IRAQ_GOVERNORATES; this lets a delivery zone typed as "دهوك", "Duhok"
 * or "Salah al-Din" still match it.
 */
const GOVERNORATE_ALIASES: Readonly<Record<string, readonly string[]>> = {
  Baghdad: ['Bagdad', 'بغداد'],
  Basra: ['Basrah', 'Al Basrah', 'البصرة', 'بصرة'],
  Nineveh: ['Ninawa', 'Ninewa', 'Ninevah', 'Mosul', 'نينوى', 'الموصل'],
  Erbil: ['Arbil', 'Irbil', 'Hawler', 'Hewler', 'أربيل', 'هولير'],
  Sulaymaniyah: [
    'Sulaymaniya',
    'Sulaimaniyah',
    'Sulaimaniya',
    'Suleimaniyah',
    'Sulaimani',
    'Slemani',
    'Halabja',
    'السليمانية',
    'حلبجة',
  ],
  Dohuk: ['Duhok', 'Dahuk', 'Duhuk', 'Dihok', 'دهوك'],
  Kirkuk: ['Kerkuk', 'كركوك'],
  Anbar: ['Ramadi', 'الأنبار', 'الرمادي'],
  Najaf: ['An Najaf', 'النجف'],
  Karbala: ['Kerbala', 'Karbalaa', 'كربلاء', 'كربلا'],
  Babil: ['Babel', 'Babylon', 'Hillah', 'Hilla', 'بابل', 'الحلة'],
  Wasit: ['Wassit', 'Kut', 'واسط', 'الكوت'],
  Diyala: ['Diyalah', 'Baqubah', 'Baquba', 'ديالى', 'ديالا', 'بعقوبة'],
  Saladin: [
    'Salah al-Din',
    'Salah ad-Din',
    'Salah El Din',
    'Salahuddin',
    'Salahaddin',
    'Salaheddin',
    'Tikrit',
    'صلاح الدين',
    'تكريت',
  ],
  Diwaniyah: [
    'Diwaniya',
    'Qadisiyah',
    'Qadisiyyah',
    'Qadisiya',
    'Al-Qadisiyyah',
    'الديوانية',
    'القادسية',
  ],
  Muthanna: ['Samawah', 'Samawa', 'المثنى', 'السماوة'],
  'Dhi Qar': [
    'Dhiqar',
    'Thi Qar',
    'Thiqar',
    'Zi Qar',
    'Nasiriyah',
    'Nasiriya',
    'ذي قار',
    'الناصرية',
  ],
  Maysan: ['Missan', 'Misan', 'Amarah', 'Amara', 'ميسان', 'العمارة'],
};

/**
 * Folds the ways one name gets typed into one key: case, Arabic letter forms
 * (أ إ آ → ا, ة → ه, ى → ي), short vowels, a leading "Al-"/"ال", the word
 * "governorate"/"محافظة", spaces and punctuation.
 */
function foldGovernorate(value: string): string {
  return value
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/governorate|province|محافظه/g, '')
    .trim()
    .replace(/^(al|el)[\s-]+/, '')
    .replace(/^ال/, '')
    .replace(/[^a-z0-9\u0621-\u064A]/g, '');
}

const GOVERNORATE_BY_FOLDED_NAME: ReadonlyMap<string, string> = new Map(
  IRAQ_GOVERNORATES.flatMap((g) =>
    [g.name, ...(GOVERNORATE_ALIASES[g.name] ?? [])].map(
      (name) => [foldGovernorate(name), g.name] as const,
    ),
  ),
);

/**
 * The checkout's name for a governorate however it was written ("دهوك",
 * "Duhok", " al-anbar "), or null when it isn't one of Iraq's 18.
 */
export function canonicalGovernorate(value: string): string | null {
  return GOVERNORATE_BY_FOLDED_NAME.get(foldGovernorate(value)) ?? null;
}

/** Whether two spellings name the same governorate (unknown names compare as typed, trimmed). */
export function isSameGovernorate(a: string, b: string): boolean {
  return (
    (canonicalGovernorate(a) ?? a.trim()) ===
    (canonicalGovernorate(b) ?? b.trim())
  );
}

export function citiesForGovernorate(governorate: string): readonly string[] {
  return IRAQ_GOVERNORATES.find((g) => g.name === governorate)?.cities ?? [];
}

export function isValidIraqCity(governorate: string, city: string): boolean {
  return citiesForGovernorate(governorate).includes(city);
}
