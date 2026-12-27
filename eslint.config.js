import js from '@eslint/js';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  // `openspec` is a local link to the spec workspace, not part of this repo.
  { ignores: ['**/dist/', '**/node_modules/', 'openspec/', 'test-results/', 'playwright-report/'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  { files: ['**/*.{js,mjs,ts}'], languageOptions: { globals: { ...globals.browser, ...globals.node } } },
  {
    // Spikes answer questions; shipped code must never depend on them.
    files: ['packages/**'],
    rules: { 'no-restricted-imports': ['error', { patterns: ['**/spikes/**'] }] },
  },
);
