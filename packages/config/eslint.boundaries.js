import { readdirSync } from 'node:fs';
import { join } from 'node:path';

import { defineConfig } from 'eslint/config';
import { createNodeResolver, importX } from 'eslint-plugin-import-x';

/**
 * Import boundaries between features: everything outside a feature may import only its `index.ts`.
 * Features are read from the disk, so a new folder is covered without touching the config.
 *
 * Paths are plain, not globs: on Windows the rule silently ignores some glob patterns.
 *
 * @param {object} options
 * @param {string} options.rootDir `import.meta.dirname` of the caller.
 * @param {string} options.featuresDir Folder that holds one folder per feature.
 * @param {string[]} [options.notFeatures] Folders in there that are something else.
 * @param {string[]} [options.outside] Other paths that import features.
 * @param {object[]} [options.zones] Further `no-restricted-paths` zones.
 * @param {string} [options.tsconfig] Set when imports use its `paths` aliases.
 */
export function createBoundaryConfig({
  rootDir,
  featuresDir,
  notFeatures = [],
  outside = [],
  zones = [],
  tsconfig,
}) {
  const entries = readdirSync(join(rootDir, featuresDir), { withFileTypes: true });
  const features = entries
    .filter((entry) => entry.isDirectory() && !notFeatures.includes(entry.name))
    .map((entry) => entry.name);

  const featureZones = features.map((feature) => ({
    target: [
      ...outside,
      ...entries.filter(({ name }) => name !== feature).map(({ name }) => `${featuresDir}/${name}`),
    ],
    from: `${featuresDir}/${feature}`,
    except: ['./index.ts'],
    message: `Import from '${feature}' (its index.ts), not from the files inside it.`,
  }));

  return defineConfig({
    files: ['**/*.{ts,tsx}'],
    plugins: { 'import-x': importX },
    settings: {
      'import-x/resolver-next': [
        createNodeResolver({
          extensions: ['.ts', '.tsx', '.js'],
          ...(tsconfig && { tsconfig: { configFile: join(rootDir, tsconfig) } }),
        }),
      ],
    },
    rules: {
      'import-x/no-restricted-paths': [
        'error',
        { basePath: rootDir, zones: [...zones, ...featureZones] },
      ],
    },
  });
}
