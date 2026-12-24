import { createEslintConfig } from '@ewm-pulse/config/eslint';
import { createBoundaryConfig } from '@ewm-pulse/config/eslint-boundaries';
import { defineConfig } from 'eslint/config';
import reactHooks from 'eslint-plugin-react-hooks';
import { reactRefresh } from 'eslint-plugin-react-refresh';

const rootDir = import.meta.dirname;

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
    extends: [reactHooks.configs.flat['recommended-latest'], reactRefresh.configs.vite()],
  },
);
