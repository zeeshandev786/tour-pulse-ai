// @ts-check
import js from '@eslint/js';
import tseslint from '@typescript-eslint/eslint-plugin';
import tsParser from '@typescript-eslint/parser';
import prettier from 'eslint-config-prettier';
import globals from 'globals';

const sharedRules = {
  ...tseslint.configs.recommended.rules,
  '@typescript-eslint/no-unused-vars': ['warn', { argsIgnorePattern: '^_' }],
  'no-console': ['warn', { allow: ['warn', 'error'] }],
  // TS-only ambient types (RequestInit, etc.) aren't real globals; tsc already catches genuine
  // undefined-variable errors, so no-undef is redundant and false-positives on type positions.
  'no-undef': 'off',
};

export default [
  { ignores: ['**/dist/**', '**/node_modules/**', '**/coverage/**', '**/dev-dist/**'] },
  js.configs.recommended,
  {
    files: ['packages/**/*.ts', 'apps/api/**/*.ts'],
    languageOptions: {
      parser: tsParser,
      parserOptions: { sourceType: 'module' },
      globals: { ...globals.node, ...globals.es2023 },
    },
    plugins: { '@typescript-eslint': tseslint },
    rules: sharedRules,
  },
  {
    files: ['apps/web/**/*.ts', 'apps/web/**/*.tsx'],
    languageOptions: {
      parser: tsParser,
      parserOptions: { sourceType: 'module' },
      globals: { ...globals.browser, ...globals.es2023, google: 'readonly' },
    },
    plugins: { '@typescript-eslint': tseslint },
    rules: sharedRules,
  },
  {
    files: ['*.js', '*.ts'],
    languageOptions: {
      parser: tsParser,
      parserOptions: { sourceType: 'module' },
      globals: { ...globals.node },
    },
    plugins: { '@typescript-eslint': tseslint },
    rules: sharedRules,
  },
  prettier,
];
