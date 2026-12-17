/** @type {import('jest').Config} */
module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  roots: ['<rootDir>/tests'],
  collectCoverageFrom: ['src/**/*.ts', '!src/server.ts', '!src/scripts/**'],
  moduleNameMapper: {
    '^@sudu/shared$': '<rootDir>/../../packages/shared/src/index.ts',
  },
};
