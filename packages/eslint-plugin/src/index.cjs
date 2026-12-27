'use strict';

const reactHooks = require('eslint-plugin-react-hooks');
const tseslint = require('typescript-eslint');

const { name, version } = require('../package.json');
const apiCallPastCore = require('./rules/apiCallPastCore.cjs');
const choiceComparedWithText = require('./rules/choiceComparedWithText.cjs');
const codeNamesUnknownField = require('./rules/codeNamesUnknownField.cjs');
const importFromInsidePackage = require('./rules/importFromInsidePackage.cjs');
const lookupFilterWithoutIsId = require('./rules/lookupFilterWithoutIsId.cjs');

const plugin = {
  meta: { name, version },
  rules: {
    'api-call-past-core': apiCallPastCore,
    'choice-compared-with-text': choiceComparedWithText,
    'code-names-unknown-field': codeNamesUnknownField,
    'import-from-inside-package': importFromInsidePackage,
    'lookup-filter-without-isid': lookupFilterWithoutIsId,
  },
  configs: {},
};

/** What an app needs, with the parser for TypeScript, so that the app installs only this and eslint. */
plugin.configs.recommended = [
  {
    name: '@eavfw/ignores',
    ignores: ['**/.next*/**', '**/wwwroot/**', '**/bin/**', '**/obj/**', '**/public/**'],
  },
  {
    name: '@eavfw/recommended',
    files: ['**/*.{ts,tsx,mts,cts,js,jsx,mjs,cjs}'],
    languageOptions: {
      parser: tseslint.parser,
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
    plugins: { '@eavfw': plugin, 'react-hooks': reactHooks },
    rules: {
      ...Object.fromEntries(Object.keys(plugin.rules).map((rule) => [`@eavfw/${rule}`, 'error'])),
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'warn',
    },
  },
  {
    // `useOneOfEach` in the `next.config.js` of an app is not a hook.
    name: '@eavfw/not-react',
    files: ['**/*.config.{js,cjs,mjs,ts}'],
    rules: { 'react-hooks/rules-of-hooks': 'off' },
  },
];

module.exports = plugin;
