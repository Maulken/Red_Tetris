module.exports = {
  testEnvironment: 'jsdom',
  testMatch: ['<rootDir>/tests/**/*.test.js'],
  collectCoverageFrom: ['src/**/*.js', '!src/client/index.js', '!src/server/index.js'],
  coverageThreshold: {
    global: { statements: 70, functions: 70, lines: 70, branches: 50 },
  },
};
