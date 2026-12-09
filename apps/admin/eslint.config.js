const nextConfig = require('@za/eslint-config/next');

module.exports = [
  ...nextConfig,
  {
    // `**/next-env.d.ts` so it also matches when lint-staged runs ESLint from the repo root.
    ignores: [
      '.next/**',
      'node_modules/**',
      '**/next-env.d.ts',
      'jest.setup.js',
      'playwright-report/**',
      'test-results/**',
    ],
  },
];
