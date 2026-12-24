import js from '@eslint/js';
import { defineConfig, globalIgnores } from 'eslint/config';
import prettier from 'eslint-config-prettier';
import globals from 'globals';
import tseslint from 'typescript-eslint';

const MAX_LINES_PER_FILE = 400;

/**
 * Shared flat config: strict, type-checked rules for TypeScript and the untyped
 * subset for plain JavaScript such as config files.
 *
 * @param {{ tsconfigRootDir: string }} options `import.meta.dirname` of the caller.
 */
export function createEslintConfig({ tsconfigRootDir }) {
  return defineConfig(
    globalIgnores([
      '**/dist/',
      '**/dist-dev/',
      '**/build/',
      '**/coverage/',
      '**/playwright-report/',
      '**/test-results/',
    ]),
    js.configs.recommended,
    tseslint.configs.strictTypeChecked,
    tseslint.configs.stylisticTypeChecked,
    // Before the project rules, because it also turns `curly` off.
    prettier,
    {
      languageOptions: {
        parserOptions: { projectService: true, tsconfigRootDir },
      },
      linterOptions: { reportUnusedDisableDirectives: 'error' },
      rules: {
        curly: ['error', 'all'],
        eqeqeq: ['error', 'always'],
        'max-lines': [
          'error',
          { max: MAX_LINES_PER_FILE, skipBlankLines: true, skipComments: true },
        ],
        'no-console': 'error',
        '@typescript-eslint/consistent-type-imports': 'error',
        '@typescript-eslint/switch-exhaustiveness-check': 'error',
      },
    },
    {
      files: ['**/*.{js,mjs,cjs}'],
      extends: [tseslint.configs.disableTypeChecked],
      languageOptions: { globals: globals.node },
    },
  );
}
