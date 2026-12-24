import { createEslintConfig } from '@ewm-pulse/config/eslint';
import { defineConfig } from 'eslint/config';
import reactHooks from 'eslint-plugin-react-hooks';
import { reactRefresh } from 'eslint-plugin-react-refresh';

export default defineConfig(createEslintConfig({ tsconfigRootDir: import.meta.dirname }), {
  files: ['src/**/*.{ts,tsx}'],
  extends: [reactHooks.configs.flat['recommended-latest'], reactRefresh.configs.vite()],
});
