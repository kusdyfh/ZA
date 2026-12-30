const reactLibraryConfig = require('@za/eslint-config/react-library');

module.exports = [
  ...reactLibraryConfig,
  // `**/` so they also match when lint-staged runs ESLint from the repo root.
  { ignores: ['**/jest.setup.js', '**/jest.image.js'] },
];
