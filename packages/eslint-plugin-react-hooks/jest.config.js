'use strict';

process.env.NODE_ENV = 'development';

module.exports = {
  setupFiles: [require.resolve('../../scripts/jest/setupEnvironment.js')],
  moduleFileExtensions: ['ts', 'js', 'json'],
  moduleNameMapper: {
    '^oxc-transform-react$': '<rootDir>/jest.oxc.js',
  },
};
