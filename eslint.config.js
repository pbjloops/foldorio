import js from '@eslint/js';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  {
    ignores: ['dist/**', 'node_modules/**', 'reports/**', 'playwright-report/**', 'test-results/**'],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['**/*.ts'],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'module',
      globals: {
        ...globals.browser,
        ...globals.es2022,
      },
    },
    rules: {
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
      '@typescript-eslint/consistent-type-imports': ['error', { prefer: 'type-imports' }],
    },
  },
  {
    // Strict purity guardrail: src/core/ must never import Three.js, DOM/UI app modules, or audio.
    files: ['src/core/**/*.ts'],
    languageOptions: {
      globals: {
        ...globals.es2022,
      },
    },
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['three', 'three/*', '../app/*', '../../app/*', '../audio/*', '../../audio/*'],
              message: 'src/core/ must remain 100% pure TypeScript with zero Three.js, DOM, or audio imports.',
            },
          ],
        },
      ],
      'no-restricted-globals': [
        'error',
        { name: 'window', message: 'src/core/ must not access browser globals.' },
        { name: 'document', message: 'src/core/ must not access DOM globals.' },
        { name: 'navigator', message: 'src/core/ must not access browser globals.' },
        { name: 'AudioContext', message: 'src/core/ must not access WebAudio globals.' },
        { name: 'speechSynthesis', message: 'Strict zero-voice / zero-TTS rule.' },
      ],
    },
  },
  {
    // Global zero-TTS / zero-voice guardrail across the entire codebase.
    files: ['src/**/*.ts'],
    rules: {
      'no-restricted-globals': [
        'error',
        { name: 'speechSynthesis', message: 'Foldorio enforces strict zero human voice / zero TTS.' },
        { name: 'SpeechSynthesisUtterance', message: 'Foldorio enforces strict zero human voice / zero TTS.' },
      ],
    },
  },
);
