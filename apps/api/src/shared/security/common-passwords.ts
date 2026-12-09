/**
 * Passwords too well known to allow, whatever their length: the
 * repository's own documented example defaults (the repository is
 * public, so anyone can read them) and very common long passwords from
 * breach lists. Compared case-insensitively, ignoring surrounding spaces.
 */
const COMMON_PASSWORDS = new Set(
  [
    // Documented example defaults in this repository (.env.example files).
    'ChangeThisPassword123',
    'ChangeThisPassword',
    'ChangeMe123456',
    // Common breach-list passwords of 10+ characters.
    'password123',
    'password1234',
    'password12345',
    'password123456',
    'passwordpassword',
    'password!123',
    'p@ssw0rd123',
    'p@ssword123',
    '1234567890',
    '12345678910',
    '0123456789',
    '0987654321',
    '9876543210',
    '123456789012',
    '1234567890123',
    '1111111111',
    '0000000000',
    'aaaaaaaaaa',
    'abcdefghij',
    'abc1234567',
    'abcd123456',
    'qwertyuiop',
    'qwertyuiop123',
    'qwerty123456',
    'qwerty12345',
    '1q2w3e4r5t',
    '1q2w3e4r5t6y',
    'zaq12wsxcde3',
    'iloveyou123',
    'iloveyou1234',
    'administrator',
    'admin12345',
    'admin123456',
    'adminadmin',
    'admin@12345',
    'welcome123',
    'welcome1234',
    'letmein123',
    'football123',
    'superman123',
    'princess123',
    'sunshine123',
    'trustno1234',
    'zastore123',
    'zastore1234',
    'za-store123',
    'zastoreadmin',
  ].map((password) => password.toLowerCase()),
);

export function isCommonPassword(password: string): boolean {
  return COMMON_PASSWORDS.has(password.trim().toLowerCase());
}
