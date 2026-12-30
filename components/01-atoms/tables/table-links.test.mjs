/**
 * Table links in dark themed sections (YaleSites-Internal#2113).
 *
 * Section themes one, three and four give links a light colour. Table cells
 * paint a light background, so without a re-point the links render white on
 * white. These read `_table.scss` and check the re-point is still emitted for
 * exactly those three themes and covers every link variable.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parse } from 'postcss';
import * as sass from 'sass';

const scss = readFileSync(new URL('./_table.scss', import.meta.url), 'utf8');

test('themes one, three and four re-point table link colours', () => {
  assert.match(scss, /@each \$section-theme in \('one', 'three', 'four'\)/);
});

test('every link colour variable is re-pointed at the cell text colour', () => {
  [
    '--color-link-base',
    '--color-link-hover',
    '--color-link-visited-base',
    '--color-link-visited-hover',
  ].forEach((v) => {
    assert.match(scss, new RegExp(`${v}: currentcolor;`), v);
  });
});

/**
 * Hover must win the cascade. The table link rule declares
 * `--color-link-hover` on the link itself, so it beats the value inherited from
 * the section root. `_yds-layout.scss` used to re-declare hover on
 * `.text-field a` and friends, which is what this test once outranked; that
 * rule is gone (YaleSites-Internal#2468). Compile the real bundle, check the
 * table rule is emitted for each theme, and check no section rule has come back
 * to compete with it.
 */
const repoRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../../..',
);

const root = parse(
  sass.compile(path.join(repoRoot, 'components/style.scss'), {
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
  }).css,
);

const selectorsDeclaring = (prop, matches) => {
  const found = [];
  root.walkRules((rule) => {
    if (!rule.selector.includes('data-section-theme')) return;
    if (!rule.some((d) => d.prop === prop)) return;
    rule.selectors.filter(matches).forEach((s) => found.push(s));
  });
  return found;
};

test('table link hover is declared on the link and nothing in a section competes', () => {
  ['one', 'three', 'four'].forEach((theme) => {
    const table = selectorsDeclaring(
      '--color-link-hover',
      (s) => s.includes(`=${theme}]`) && /table td a$/.test(s),
    );
    assert.ok(table.length, `table rule emitted for theme ${theme}`);
  });

  const section = selectorsDeclaring('--color-link-hover', (s) =>
    /\.text-field a$/.test(s),
  );
  assert.deepEqual(
    section,
    [],
    'a section rule re-declaring hover on .text-field a would override ' +
      'inherited hover colours again',
  );
});
