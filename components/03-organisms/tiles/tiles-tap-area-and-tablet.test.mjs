/**
 * Pins the tile tap area and the tablet grid (YaleSites-Internal#2644).
 *
 * Run with the Node test runner:
 *   node --test components/03-organisms/tiles/tiles-tap-area-and-tablet.test.mjs
 *
 * Asserted against compiled CSS: the tablet widths come out of a cascade of
 * overlapping breakpoint rules, so the source alone does not show what wins.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { parse } from 'postcss';
import * as sass from 'sass';

const componentDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(componentDir, '../../..');

const compile = (file) =>
  parse(
    sass.compile(path.join(repoRoot, 'components', file), {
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

const tileItem = compile('02-molecules/tile-item/_yds-tile-item.scss');
const tiles = compile('03-organisms/tiles/_yds-tiles.scss');

/** Merged declarations of every rule with this selector at this viewport. */
const declarationsAt = (root, selector, viewport) => {
  const found = {};
  root.walkRules((rule) => {
    const selectors = rule.selectors.map((s) => s.replace(/\s+/g, ' '));
    const media = rule.parent.type === 'atrule' ? rule.parent.params : '';
    const min = Number(media.match(/min-width:\s*([\d.]+)px/)?.[1] ?? 0);
    const max = Number(media.match(/max-width:\s*([\d.]+)px/)?.[1] ?? Infinity);
    if (selectors.includes(selector) && viewport >= min && viewport <= max) {
      rule.walkDecls((d) => {
        found[d.prop] = d.value;
      });
    }
  });
  return found;
};

test('the link covers the whole tile', () => {
  const cover = declarationsAt(tileItem, '.tile__item__link::after', 375);
  assert.equal(cover.position, 'absolute');
  assert.equal(cover.inset, '0');

  // The tile has to stay the box the cover is measured from: a positioned link
  // would shrink the tap area back to the line of text.
  assert.equal(
    declarationsAt(tileItem, '.tile__item', 375).position,
    'relative',
  );
  assert.equal(
    declarationsAt(tileItem, '.tile__item__link', 375).position,
    undefined,
  );
});

test('the pressed state and focus ring are drawn on the tile', () => {
  assert.match(
    declarationsAt(tileItem, '.tile__item__link:active::after', 375)[
      'box-shadow'
    ],
    /^inset /,
  );
  const ring = declarationsAt(
    tileItem,
    '.tile__item__link:focus-visible::after',
    375,
  );
  assert.match(ring.outline, /solid/);
  assert.match(ring['outline-offset'], /-3/);
});

const FOUR = '[data-component-grid-count=four] .tiles__wrap > *';
const THREE = '[data-component-grid-count=three] .tiles__wrap > *';

[768, 991].forEach((viewport) => {
  test(`four-column sets are two across at ${viewport}px`, () => {
    const item = declarationsAt(tiles, FOUR, viewport);
    assert.match(item.flex, /^0 0 calc\(50%/);
    assert.match(item['max-width'], /^calc\(50%/);
  });

  test(`a leftover three-column tile cannot stretch at ${viewport}px`, () => {
    assert.match(
      declarationsAt(tiles, THREE, viewport)['max-width'],
      /^calc\(33\.33%/,
    );
  });
});

test('desktop keeps four across', () => {
  const item = declarationsAt(tiles, FOUR, 992);
  assert.match(item.flex, /^1 0 calc\(25%/);
  assert.match(item['max-width'], /^calc\(25%/);
});

test('the smaller heading is for tablets only', () => {
  ['three', 'four'].forEach((count) => {
    const heading = `.tiles[data-component-grid-count=${count}] .tile__item__heading`;
    assert.equal(
      declarationsAt(tileItem, heading, 768)['font-size'],
      '1.75rem',
    );
    [767, 992].forEach((viewport) =>
      assert.equal(
        declarationsAt(tileItem, heading, viewport)['font-size'],
        undefined,
      ),
    );
  });
});
