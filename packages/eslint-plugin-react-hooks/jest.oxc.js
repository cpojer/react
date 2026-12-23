'use strict';

// Use Node's loader for the ESM native binding in Jest's CommonJS runtime.
const load = process.getBuiltinModule('module').createRequire(__filename);
module.exports = {transformSync: load('oxc-transform-react').transformSync};
