// @ts-check
import eslint from '@eslint/js';
import tseslint from 'typescript-eslint';
import nx from '@nx/eslint-plugin';
import globals from 'globals';

// Import Prettier plugin for formatting rules - use dynamic import with .default
const prettierPlugin = await import('eslint-plugin-prettier');

// Create a proper config object for Prettier instead of using the string extends
const prettierConfig = {
  plugins: { 'prettier': prettierPlugin.default },
  rules: {
    'prettier/prettier': ['error', {
      endOfLine: 'auto',
    }],
    'arrow-body-style': 'off',
    'prefer-arrow-callback': 'off',
  },
};

// Base configuration that applies to all files
export default tseslint.config(
  eslint.configs.recommended,
  
  // JavaScript/TypeScript base rules from typescript-eslint
  ...tseslint.configs.recommended,
  
  // NX plugin for module boundaries and dependency checks
  {
    plugins: { '@nx': nx },
    rules: {
      '@nx/enforce-module-boundaries': [
        'error',
        {
          enforceBuildableLibDependency: true,
          allow: [],
          depConstraints: [
            {
              sourceTag: '*',
              onlyDependOnLibsWithTags: ['*'],
            },
          ],
        },
      ],
    },
  },
  
  // Prettier integration - should run last
  prettierConfig,
  
  // Global ignores
  {
    ignores: ['**/node_modules/', '**/dist/', '**/.next/', '**/coverage/', '**/temp/'],
  },
  
  // Language options that apply to all files
  {
    languageOptions: {
      globals: {
        ...globals.browser,
        ...globals.node,
        ...globals.jest,
      },
    },
  },
  
  // TypeScript-specific parser options
  {
    files: ['**/*.ts', '**/*.tsx'],
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
  },
  
  // JavaScript-specific rules
  {
    files: ['**/*.js', '**/*.jsx'],
    languageOptions: {
      sourceType: 'module',
    },
  },
  
  // React-specific configuration
  {
    files: ['**/*.tsx', '**/*.jsx'],
    rules: {
      '@typescript-eslint/explicit-module-boundary-types': 'off',
    },
  },
  
  // Playwright E2E tests
  {
    files: ['apps/frontend-e2e/**/*.{ts,js}'],
    ...(await import('eslint-plugin-playwright')).default.configs['flat/recommended'],
  },
  
  // Next.js specific rules for frontend app
  {
    files: ['apps/frontend/**/*.{ts,tsx,js,jsx}'],
    plugins: { '@next/next': await import('@next/eslint-plugin-next') },
    rules: {
      '@next/next/no-css-tags': 'off',
      '@next/next/google-font-display': 'off',
    },
  },
  
  // NestJS specific rules for backend app
  {
    files: ['apps/backend/**/*.{ts,js}'],
    languageOptions: {
      sourceType: 'commonjs',
    },
  },
);