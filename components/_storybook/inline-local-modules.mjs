/**
 * Turns a behavior file that imports local `.mjs` helpers into the single
 * classic script a `node:vm` test can run.
 *
 * Drupal loads component JS as classic scripts, and the build bundles a
 * behavior's local imports into it, so shipped code has no `import`. A test
 * that evaluates the source in a sandbox (see drupal-once.mjs) cannot take an
 * `import`; this inlines each local `.mjs` import the way the bundle does, so
 * the test still runs the behavior with its helpers exactly as shipped.
 *
 * It handles only what the gallery viewer modules use: `import x from` and
 * `import { a, b } from` of a relative `.mjs` path, with `export const`,
 * `export function` and `export default <name>;` in the helper. Helpers must
 * not reuse each other's top-level names, which a bundler would also reject.
 */
import path from 'node:path';
import { readFileSync } from 'node:fs';

const LOCAL_IMPORT = /^import [^;]*? from '(\.[^']+\.mjs)';\n/gm;

/**
 * @param {string} entryPath absolute path of the behavior file.
 * @returns {string} the behavior's source with its local imports inlined.
 */
const inlineLocalModules = (entryPath) => {
  const seen = new Set([entryPath]);

  const load = (file) => {
    const directory = path.dirname(file);
    const dependencies = [];
    const body = readFileSync(file, 'utf8').replace(
      LOCAL_IMPORT,
      (_import, specifier) => {
        const dependency = path.resolve(directory, specifier);

        if (!seen.has(dependency)) {
          seen.add(dependency);
          dependencies.push(load(dependency));
        }

        return '';
      },
    );

    return [
      ...dependencies,
      body
        .replace(/^export default \w+;\s*$/gm, '')
        .replace(/^export (?=const |function |class |let )/gm, ''),
    ].join('\n');
  };

  return load(entryPath);
};

export default inlineLocalModules;
