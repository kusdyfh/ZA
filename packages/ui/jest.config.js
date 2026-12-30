/** Component tests for the shared UI primitives — jsdom + React Testing Library. */
module.exports = {
  rootDir: 'src',
  testEnvironment: 'jest-environment-jsdom',
  transform: {
    '^.+\\.tsx?$': ['ts-jest', { tsconfig: '<rootDir>/../tsconfig.json' }],
  },
  // The pictures a component imports: only their address matters here.
  moduleNameMapper: { '\\.svg$': '<rootDir>/../jest.image.js' },
  testRegex: '.*\\.spec\\.tsx?$',
  moduleFileExtensions: ['ts', 'tsx', 'js', 'json'],
  setupFilesAfterEnv: ['<rootDir>/../jest.setup.js'],
};
