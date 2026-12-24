import { createEslintConfig } from '@ewm-pulse/config/eslint';
import { defineConfig, globalIgnores } from 'eslint/config';

export default defineConfig(
  globalIgnores(['src/openapi.generated.ts']),
  createEslintConfig({ tsconfigRootDir: import.meta.dirname }),
);
