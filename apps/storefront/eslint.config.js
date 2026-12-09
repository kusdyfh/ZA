const nextConfig = require('@za/eslint-config/next');

module.exports = [
  ...nextConfig,
  {
    ignores: [
      '.next/**',
      'node_modules/**',
      // `**/` so it also matches when lint-staged runs ESLint from the repo root.
      '**/next-env.d.ts',
      'jest.setup.js',
      'scripts/**',
      'playwright-report/**',
      'test-results/**',
    ],
  },
];
