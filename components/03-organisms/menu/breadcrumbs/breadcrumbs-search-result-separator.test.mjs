/**
 * Guards the breadcrumb separator colour inside a Search Result
 * (YaleSites-Internal#2483).
 *
 * Run with the Node test runner (no extra dependency):
 *   node --test components/03-organisms/menu/breadcrumbs/breadcrumbs-search-result-separator.test.mjs
 *
 * The slash between breadcrumb links is a `::after` pseudo-element on
 * `.breadcrumbs__item`, drawn in the item's `color`. A fixed gray-brown there
 * nearly vanishes on bright blue and stays faint on navy, so inside a Search
 * Result the item colour must follow the section foreground, falling back to
 * the old gray-brown on white sections.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { parse } from 'postcss';
import * as sass from 'sass';

const componentDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(componentDir, '../../../..');

const { css } = sass.compile(path.join(componentDir, '_yds-breadcrumbs.scss'), {
  loadPaths: [repoRoot, path.join(repoRoot, 'node_modules')],
  importers: [
    {
      findFileUrl(url) {
        return url.startsWith('~')
          ? pathToFileURL(path.join(repoRoot, 'node_modules', url.slice(1)))
          : null;
      },
    },
  ],
  quietDeps: true,
  logger: sass.Logger.silent,
});

/** Colour values set on a breadcrumb item inside a Search Result. */
const itemColors = [];

parse(css).walkRules((rule) => {
  const matches = rule.selectors.some(
    (selector) =>
      selector.replace(/\s+/g, ' ') === '.search-result .breadcrumbs__item',
  );

  if (!matches) {
    return;
  }

  rule.walkDecls('color', (declaration) => itemColors.push(declaration.value));
});

test('the Search Result breadcrumb separator follows the section colour', () => {
  assert.equal(itemColors.length, 1, 'expected one colour rule');
  assert.match(itemColors[0], /^var\(\s*--color-section-foreground\s*,/);
});

test('white sections keep the gray-brown separator as the fallback', () => {
  assert.match(itemColors[0], /,\s*var\(--color-basic-brown-gray\)\s*\)$/);
});
