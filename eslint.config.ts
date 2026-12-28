import js from '@eslint/js';
import { defineConfig, globalIgnores } from 'eslint/config';
import astro from 'eslint-plugin-astro';
import jsxA11y from 'eslint-plugin-jsx-a11y-x';
import tseslint from 'typescript-eslint';

export default defineConfig([
  globalIgnores([
    'dist/',
    '.astro/',
    'node_modules/',
    'prototype/',
    'playwright-report/',
    'test-results/',
    '.lighthouseci/',
  ]),
  js.configs.recommended,
  tseslint.configs.recommended,
  astro.configs['flat/recommended'],
  astro.configs['flat/jsx-a11y-recommended'],
  { files: ['**/*.tsx'], ...jsxA11y.configs.recommended },
  {
    // Motor da home (ADR 010): JS de navegador, com estilo compacto vindo do protótipo.
    files: ['src/scripts/emaki/*.js'],
    rules: {
      'no-undef': 'off',
      'no-cond-assign': 'off',
      '@typescript-eslint/no-unused-expressions': 'off',
    },
  },
]);
