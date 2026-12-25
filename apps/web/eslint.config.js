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

const PHYSICAL_DIRECTION = [
  String.raw`(^|[\s:])-?(text-(left|right)|[mp][lr]-|scroll-[mp][lr]-|(left|right)-|float-(left|right))`,
  String.raw`(^|[\s:])(border-[lr]|rounded-([lr]|[tb][lr])|slide-(in-from|out-to)-(left|right))(-|\s|$)`,
].join('|');
const physicalDirectionMessage =
  'Use a logical class, such as ms-2, text-end or border-s, so that it is mirrored in Arabic.';

/** Two letters in a row. The name of the app is the same in every language. */
const WORDS = String.raw`^(?!\W*ewm-pulse\W*$)[^]*[a-z\u0600-\u06ff]{2}`;
/** The same, but not the key of a message, such as `page.stock`. */
const WORDS_NOT_KEY = String.raw`^(?![a-z]\w*(\.\w+)+$)[^]*[a-z\u0600-\u06ff]{2}`;
const TEXT_PROPS =
  '/^(aria-(label|description|roledescription|valuetext)|alt|placeholder|title|label|xLabel|description|message|emptyMessage|text|hint|note|period|detail|total)$/';
const TEXT_WITHIN = [
  `> Literal[value=/${WORDS}/i]`,
  `> TemplateLiteral > TemplateElement[value.raw=/${WORDS}/i]`,
  // Not what is compared, only what comes out.
  `> :matches(ConditionalExpression, LogicalExpression) > Literal:matches(.consequent, .alternate, .right)[value=/${WORDS}/i]`,
  `> :matches(ConditionalExpression, LogicalExpression) > TemplateLiteral > TemplateElement[value.raw=/${WORDS}/i]`,
];
const HARD_CODED_TEXT = [
  `JSXText[value=/${WORDS}/i]`,
  ...TEXT_WITHIN.map(
    (text) => `:matches(JSXElement, JSXFragment) > JSXExpressionContainer ${text}`,
  ),
  `JSXAttribute[name.name=${TEXT_PROPS}] > Literal[value=/${WORDS}/i]`,
  ...TEXT_WITHIN.map(
    (text) => `JSXAttribute[name.name=${TEXT_PROPS}] > JSXExpressionContainer ${text}`,
  ),
  // The props of a component that are put together somewhere else, such as the note of a tile.
  `Property[key.name=${TEXT_PROPS}]:not([key.name='classNames'] Property) > Literal[value=/${WORDS_NOT_KEY}/i]`,
  `Property[key.name=${TEXT_PROPS}] > TemplateLiteral > TemplateElement[value.raw=/${WORDS}/i]`,
];
const hardCodedTextMessage =
  'Users read this: put it into src/shared/i18n/messages, in both languages, and call t().';

const colorAndDirectionRules = [
  { selector: `Literal[value=/${RAW_COLOR}/i]`, message: rawColorMessage },
  { selector: `TemplateElement[value.raw=/${RAW_COLOR}/i]`, message: rawColorMessage },
  { selector: `Literal[value=/${PHYSICAL_DIRECTION}/]`, message: physicalDirectionMessage },
  {
    selector: `TemplateElement[value.raw=/${PHYSICAL_DIRECTION}/]`,
    message: physicalDirectionMessage,
  },
];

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
        ...colorAndDirectionRules,
        ...HARD_CODED_TEXT.map((selector) => ({ selector, message: hardCodedTextMessage })),
      ],
      'no-restricted-imports': ['error', { paths: [toastImport, chartImport] }],
      'no-restricted-globals': [
        'error',
        { name: 'fetch', message: 'Call the API through src/shared/api/client.ts.' },
      ],
    },
  },
  {
    // Nobody but us reads these.
    files: ['**/*.test.{ts,tsx}', 'src/test/**', 'src/app/showcase/**'],
    rules: { 'no-restricted-syntax': ['error', ...colorAndDirectionRules] },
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
