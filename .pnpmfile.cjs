'use strict';

const fs = require('node:fs');
const path = require('node:path');

module.exports = {
  hooks: {
    updateConfig(config) {
      // pnpm 10's optimistic check can miss a lockfile-only change, e.g.
      // after switching branches. Only use it for the installed lockfile.
      const wanted = path.join(__dirname, 'pnpm-lock.yaml');
      const installed = path.join(__dirname, 'node_modules/.pnpm/lock.yaml');
      config.optimisticRepeatInstall =
        config.optimisticRepeatInstall &&
        !config.force &&
        !config.lockfileOnly &&
        fs.existsSync(installed) &&
        fs.existsSync(wanted) &&
        fs.readFileSync(wanted).equals(fs.readFileSync(installed));
      return config;
    },
  },
};
