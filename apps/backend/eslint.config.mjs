// @ts-check
import rootConfig from '../../eslint.config.js';
import eslint from '@eslint/js';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  ...rootConfig,
  {
    ignores: ['eslint.config.mjs'],
  },
  {
    languageOptions: {
      sourceType: 'commonjs',
    },
  },
);
