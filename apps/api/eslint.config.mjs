import { readdirSync } from 'node:fs';
import { join } from 'node:path';

import { createEslintConfig } from '@ewm-pulse/config/eslint';
import { defineConfig, globalIgnores } from 'eslint/config';
import { createNodeResolver, importX } from 'eslint-plugin-import-x';

const entries = readdirSync(join(import.meta.dirname, 'src'), { withFileTypes: true });

/** Every folder in `src` is a feature, apart from `shared`. New ones are picked up by themselves. */
const features = entries
  .filter((entry) => entry.isDirectory() && entry.name !== 'shared')
  .map((entry) => entry.name);

// Plain paths, not globs: on Windows the rule silently ignores some glob patterns.
const boundaries = [
  {
    target: './src/shared',
    from: './src',
    except: ['./shared'],
    message: 'shared must not depend on features or on the application.',
  },
  ...features.map((feature) => ({
    target: [
      './test',
      ...entries.filter(({ name }) => name !== feature).map(({ name }) => `./src/${name}`),
    ],
    from: `./src/${feature}`,
    except: ['./index.ts'],
    message: `Import from '${feature}' (its index.ts), not from the files inside it.`,
  })),
];

export default defineConfig(
  globalIgnores(['src/shared/database/generated/']),
  createEslintConfig({ tsconfigRootDir: import.meta.dirname }),
  {
    files: ['**/*.ts'],
    plugins: { 'import-x': importX },
    settings: {
      'import-x/resolver-next': [createNodeResolver({ extensions: ['.ts', '.js'] })],
    },
    rules: {
      'import-x/no-restricted-paths': [
        'error',
        { basePath: import.meta.dirname, zones: boundaries },
      ],
      // Nest modules are classes whose only content is their decorator.
      '@typescript-eslint/no-extraneous-class': ['error', { allowWithDecorator: true }],
      // Nest types its options as classes but expects plain objects.
      '@typescript-eslint/no-unsafe-class-instance-assignment': 'off',
    },
  },
);
