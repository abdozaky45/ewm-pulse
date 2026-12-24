import { createEslintConfig } from '@ewm-pulse/config/eslint';
import { createBoundaryConfig } from '@ewm-pulse/config/eslint-boundaries';
import { defineConfig, globalIgnores } from 'eslint/config';

const rootDir = import.meta.dirname;

export default defineConfig(
  globalIgnores(['src/shared/database/generated/']),
  createEslintConfig({ tsconfigRootDir: rootDir }),
  createBoundaryConfig({
    rootDir,
    featuresDir: './src',
    notFeatures: ['shared'],
    outside: ['./test'],
    zones: [
      {
        target: './src/shared',
        from: './src',
        except: ['./shared'],
        message: 'shared must not depend on features or on the application.',
      },
    ],
  }),
  {
    files: ['**/*.ts'],
    rules: {
      // Nest modules are classes whose only content is their decorator.
      '@typescript-eslint/no-extraneous-class': ['error', { allowWithDecorator: true }],
      // Nest types its options as classes but expects plain objects.
      '@typescript-eslint/no-unsafe-class-instance-assignment': 'off',
    },
  },
);
