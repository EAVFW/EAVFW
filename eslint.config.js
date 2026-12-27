import eslint from '@eslint/js';
import tseslint from 'typescript-eslint';
import prettier from 'eslint-config-prettier';
import reactHooks from 'eslint-plugin-react-hooks';

/* Rules for the new packages (ADR-0007) */

const NEW_FILES = [
  'packages/{core,apps-adapter,ui-fluent,ui-shadcn,kit-contract,showcase,playground,parity}/**/*.{ts,tsx}',
  'packages/eslint-plugin/**/*.{ts,cjs}',
  'examples/own-ui/*.{ts,tsx}',
  'eslint.config.test.ts',
];

const noDefaultExport = {
  selector: 'ExportDefaultDeclaration',
  message: 'Prefer named exports over default exports (see ADR-0003).',
};
const noModuleState = {
  selector: ':matches(Program, Program > ExportNamedDeclaration) > VariableDeclaration[kind="let"]',
  message: 'Module state is shared by every page. Keep it in React or in the session.',
};
const noSideEffects = {
  selector: 'Program > ExpressionStatement:not([directive])',
  message: 'Importing a module must not change anything.',
};
const noLiteralColours = ['Literal[value', 'TemplateElement[value.raw'].map((start) => ({
  selector: `${start}=/#[0-9a-fA-F]{3,8}\\b|\\b(rgb|hsl)a?\\(/]`,
  message: 'Use a theme token. Fixed values belong in metrics.ts or styles.css.',
}));
const coreDrawsOnlyKitParts = [
  {
    selector: 'JSXAttribute[name.name=/^(style|className)$/]',
    message: 'The core has no styles. Use a kit part.',
  },
  {
    selector:
      'JSXOpeningElement[name.type="JSXIdentifier"][name.name=/^[a-z]/]' +
      ':not(:has(> JSXAttribute[name.name="role"][value.value="tabpanel"]))',
    message: 'The core draws only kit parts, plus the tab panel.',
  },
  {
    selector: 'MemberExpression[object.name="kit"][property.name="name"]',
    message: 'The core must not know which kit is in use. Use a preset.',
  },
];

/** Setting the rule twice replaces the list, so every use starts from this one. */
const restrictedSyntax = [noDefaultExport, noModuleState, noSideEffects];
const errorOn = (...selectors) => ({ 'no-restricted-syntax': ['error', ...selectors] });

const TIMERS = ['setTimeout', 'setInterval', 'requestAnimationFrame'];
const noTimers = 'No timers. Use wait or useAfter from data/timers.ts.';

const newPackages = [
  {
    files: ['packages/{ui-shadcn,showcase}/*.cjs'],
    languageOptions: {
      sourceType: 'commonjs',
      globals: { module: 'writable', require: 'readonly', __dirname: 'readonly' },
    },
    rules: { '@typescript-eslint/no-require-imports': 'off' },
  },
  {
    files: NEW_FILES,
    plugins: { 'react-hooks': reactHooks },
    linterOptions: { reportUnusedDisableDirectives: 'error' },
    rules: {
      ...eslint.configs.recommended.rules,
      ...Object.assign({}, ...tseslint.configs.recommended.map((config) => config.rules)),
      '@typescript-eslint/no-non-null-assertion': 'error',
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'error',
      'no-console': 'error',
      complexity: ['error', 20],
      'max-lines': ['error', { max: 400, skipBlankLines: true, skipComments: true }],
      'max-lines-per-function': ['error', { max: 120, skipBlankLines: true, skipComments: true }],
      'no-restricted-globals': [
        'error',
        ...TIMERS.map((name) => ({ name, message: noTimers })),
        { name: 'CustomEvent', message: 'No event bus. Use props or the session.' },
      ],
      'no-restricted-properties': [
        'error',
        ...['window', 'globalThis'].flatMap((object) =>
          TIMERS.map((property) => ({ object, property, message: noTimers })),
        ),
      ],
      ...errorOn(...restrictedSyntax),
    },
  },
  {
    // ESLint loads a plugin as it is, so this package is CommonJS (ADR-0002).
    files: ['packages/eslint-plugin/**/*.cjs'],
    languageOptions: {
      sourceType: 'commonjs',
      globals: { module: 'writable', require: 'readonly' },
    },
    rules: {
      '@typescript-eslint/no-require-imports': 'off',
      'no-restricted-syntax': 'off',
      // A rule is one function with its helpers inside.
      'max-lines-per-function': 'off',
    },
  },
  {
    files: ['packages/core/**/*.{ts,tsx}'],
    rules: errorOn(...restrictedSyntax, ...coreDrawsOnlyKitParts),
  },
  {
    files: ['packages/ui-*/**/*.{ts,tsx}'],
    ignores: ['**/metrics.ts'],
    rules: errorOn(...restrictedSyntax, ...noLiteralColours),
  },
  {
    files: ['packages/core/src/data/{timers,useDebounced,useProgress}.ts'],
    rules: { 'no-restricted-globals': 'off', 'no-restricted-properties': 'off' },
  },
  {
    files: ['**/*.test.{ts,tsx}', '**/testPage.tsx'],
    ignores: [
      'packages/!(core|apps-adapter|ui-fluent|ui-shadcn|kit-contract|showcase|playground|parity|eslint-plugin)/**',
    ],
    rules: { ...errorOn(noDefaultExport, noModuleState), 'max-lines-per-function': 'off' },
  },
  {
    // They write a manifest to a folder of their own, before and after each test.
    files: ['packages/eslint-plugin/src/manifest.test.ts'],
    rules: { 'no-restricted-syntax': 'off' },
  },
  {
    files: ['packages/showcase/src/{main,pane}.tsx', 'packages/playground/src/main.tsx'],
    rules: errorOn(noDefaultExport, noModuleState),
  },
  {
    files: ['packages/{showcase,playground}/*.config.ts'],
    rules: errorOn(noModuleState, noSideEffects),
  },
];

export default tseslint.config(
  {
    ignores: [
      'node_modules/**',
      'external/**',
      'sandbox/**',
      'bin/**',
      'obj/**',
      'spikes/**',
      '**/dist/**',
      'website/**',
      '**/*.d.ts',
    ],
  },
  eslint.configs.recommended,
  ...tseslint.configs.recommended,
  prettier,
  {
    files: ['packages/*/src/**/*.{ts,tsx}'],
    linterOptions: {
      reportUnusedDisableDirectives: 'warn',
    },
    rules: {
      /* Project-specific rules (from coding standards) */
      '@typescript-eslint/no-explicit-any': 'warn',
      '@typescript-eslint/ban-ts-comment': 'warn',
      '@typescript-eslint/no-unused-vars': 'warn',
      '@typescript-eslint/no-require-imports': 'warn',
      'no-console': 'warn',
      'no-empty': 'warn',
      'max-lines': ['warn', { max: 400, skipBlankLines: true, skipComments: true }],
      'no-restricted-syntax': [
        'warn',
        {
          selector: 'ExportDefaultDeclaration',
          message: 'Prefer named exports over default exports (see ADR-0003).',
        },
      ],

      /* Downgrade inherited error-level rules to warn */
      'prefer-const': 'warn',
      'no-var': 'warn',
      'no-useless-escape': 'warn',
      'no-fallthrough': 'warn',
      'no-useless-assignment': 'warn',
      'no-empty-pattern': 'warn',
      'no-case-declarations': 'warn',
      'no-async-promise-executor': 'warn',
      'no-useless-catch': 'warn',
      'prefer-spread': 'warn',
      'prefer-rest-params': 'warn',
      '@typescript-eslint/no-empty-object-type': 'warn',
      '@typescript-eslint/no-non-null-asserted-optional-chain': 'warn',
      '@typescript-eslint/no-unsafe-function-type': 'warn',
      '@typescript-eslint/no-unused-expressions': 'warn',
      '@typescript-eslint/no-this-alias': 'warn',
      '@typescript-eslint/no-wrapper-object-types': 'warn',
    },
  },
  ...newPackages,
);
