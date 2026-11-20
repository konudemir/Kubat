// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*', 'node_modules/*', 'android/*', 'ios/*', 'supabase/*', 'coverage/*'],
  },
  {
    rules: {
      // TypeScript already validates namespace members (false positives on `export *`).
      'import/namespace': 'off',
      // React-Compiler-oriented rules: kept visible as warnings (we don't use the compiler).
      'react-hooks/set-state-in-effect': 'warn',
      'react-hooks/purity': 'warn',
      'react-hooks/refs': 'warn',
      'react-hooks/preserve-manual-memoization': 'warn',
      // Colors must come from src/theme/colors.ts (see CLAUDE.md).
      'no-restricted-syntax': [
        'error',
        {
          selector: "Literal[value=/^#[0-9a-fA-F]{3,8}$/]",
          message: 'Use theme color tokens from src/theme/colors.ts instead of raw hex colors.',
        },
      ],
    },
  },
  {
    files: ['src/theme/**', 'app.config.ts', 'scripts/**', '**/__tests__/**'],
    rules: { 'no-restricted-syntax': 'off' },
  },
]);
