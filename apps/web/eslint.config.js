import { createEslintConfig } from '@ewm-pulse/config/eslint';
import { createBoundaryConfig } from '@ewm-pulse/config/eslint-boundaries';
import query from '@tanstack/eslint-plugin-query';
import { defineConfig } from 'eslint/config';
import reactHooks from 'eslint-plugin-react-hooks';
import { reactRefresh } from 'eslint-plugin-react-refresh';

const rootDir = import.meta.dirname;

const NAMED_COLORS =
  'white|black|slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose';
const RAW_COLOR = [
  String.raw`#([\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})(?![\w-])`,
  String.raw`\b(rgb|hsl|hwb|lab|lch|oklab|oklch)a?\(`,
  // Tailwind's own palette, which the app removes.
  String.raw`\b(bg|text|border|ring|outline|fill|stroke|shadow|from|via|to|decoration)-(${NAMED_COLORS})\b`,
].join('|');
const chartImport = {
  name: 'recharts',
  message: 'Use the chart components in src/shared/charts, which follow the theme.',
};
const toastImport = {
  name: 'sonner',
  message:
    'Failed mutations are shown by src/app/providers/query-client.ts, failed queries inline.',
};
const rawColorMessage = 'Use a colour token (src/app/styles/tokens.css), so that both themes work.';

export default defineConfig(
  createEslintConfig({ tsconfigRootDir: rootDir }),
  createBoundaryConfig({
    rootDir,
    featuresDir: './src/features',
    outside: ['./src/app', './src/shared', './src/test', './src/main.tsx'],
    tsconfig: 'tsconfig.app.json',
    zones: [
      {
        target: './src/shared',
        from: './src',
        except: ['./shared', './test'],
        message: 'shared must not depend on features or on the application.',
      },
      {
        target: './src/features',
        from: './src/app',
        message: 'Features must not depend on the application that puts them together.',
      },
    ],
  }),
  {
    files: ['src/**/*.{ts,tsx}'],
    extends: [
      reactHooks.configs.flat['recommended-latest'],
      reactRefresh.configs.vite(),
      query.configs['flat/recommended'],
    ],
    rules: {
      'no-restricted-syntax': [
        'error',
        { selector: `Literal[value=/${RAW_COLOR}/i]`, message: rawColorMessage },
        { selector: `TemplateElement[value.raw=/${RAW_COLOR}/i]`, message: rawColorMessage },
      ],
      'no-restricted-imports': ['error', { paths: [toastImport, chartImport] }],
      'no-restricted-globals': [
        'error',
        { name: 'fetch', message: 'Call the API through src/shared/api/client.ts.' },
      ],
    },
  },
  {
    files: ['src/app/providers/query-client.ts', 'src/shared/ui/toaster.tsx', '**/*.test.tsx'],
    rules: { 'no-restricted-imports': ['error', { paths: [chartImport] }] },
  },
  {
    files: ['src/shared/charts/**/*.{ts,tsx}'],
    rules: { 'no-restricted-imports': ['error', { paths: [toastImport] }] },
  },
  {
    files: ['src/shared/api/client.ts'],
    rules: { 'no-restricted-globals': 'off' },
  },
);
