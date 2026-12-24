# @ewm-pulse/config

Shared tooling configuration for every package in the workspace.

| Export                                 | Use                                                                                                       |
| -------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| `@ewm-pulse/config/tsconfig.base.json` | Strict compiler options. Each app sets its own `module`, `lib` and `jsx`.                                 |
| `@ewm-pulse/config/eslint`             | `createEslintConfig({ tsconfigRootDir })`: strict, type-checked ESLint rules.                             |
| `@ewm-pulse/config/eslint-boundaries`  | `createBoundaryConfig({ rootDir, featuresDir, … })`: features are imported only through their `index.ts`. |
| `@ewm-pulse/config/prettier`           | Formatting rules.                                                                                         |

```js
// eslint.config.js
import { createEslintConfig } from '@ewm-pulse/config/eslint';

export default createEslintConfig({ tsconfigRootDir: import.meta.dirname });
```

```json
{ "extends": "@ewm-pulse/config/tsconfig.base.json" }
```
