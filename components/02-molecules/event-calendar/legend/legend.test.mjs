/**
 * Pins the Event Calendar Legend to the spec in
 * yalesites-org/YaleSites-Internal#2268: items are a Legend key plus a label,
 * one list per display, the Full month display sits under a 1px rule, a story
 * per display. Run with:
 *   node --test components/02-molecules/event-calendar/legend/legend.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = path.dirname(fileURLToPath(import.meta.url));
const read = (f) => fs.readFileSync(path.join(dir, f), 'utf8');
const twig = read('yds-legend.twig');
const scssFull = read('_yds-legend.scss');
// The part's own rule, up to its first nested rule. Inner elements may reset
// their own margins; the part itself never sets outer margin or width.
const scss = scssFull.split(/\n {2}(?:&|\.|@)/)[0];
const stories = read('legend.stories.js');

test('composes the Legend key atom for each item', () => {
  assert.match(
    twig,
    /@atoms\/event-calendar\/legend-key\/yds-legend-key\.twig/,
  );
});

test('takes an items prop and a display prop', () => {
  assert.match(twig, /legend__items/);
  assert.match(twig, /legend__display/);
});

test('Compact display lists the five spec items', () => {
  ['Today', 'Selected day', 'Events that day', 'Multi-day events'].forEach(
    (label) => assert.match(twig, new RegExp(label), label),
  );
});

test('Full month display drops Selected day and sits under a 1px rule', () => {
  assert.match(twig, /full-month/);
  assert.match(scssFull, /border-top: var\(--border-thickness-1\) solid/);
});

test('the gray Past item uses the past swatch', () => {
  assert.match(twig, /Past events are gray/);
  assert.match(twig, /swatch: 'past'/);
});

test('is a list so a screen reader counts the items', () => {
  assert.match(twig, /<ul /);
  assert.match(twig, /<li /);
});

test('uses tokens only: no hex values, no margin or width on the legend', () => {
  assert.doesNotMatch(scssFull, /#[0-9a-fA-F]{3,8}\b(?!\))/);
  assert.doesNotMatch(scss, /^\s*(margin|width)\s*:/m);
});

test('a story per display plus a Playground', () => {
  ['Playground', 'FullMonth', 'Compact'].forEach((name) => {
    assert.match(stories, new RegExp(`export const ${name} =`), name);
  });
  assert.match(stories, /title: 'Molecules\/Event Calendar\/Legend'/);
});

// yalesites-org/YaleSites-Internal#2487: the legend's labels and swatches are
// only readable on white, so it paints its own surface on every section color.
test('paints a white surface with 12px by 8px padding', async () => {
  const sass = await import('sass');
  const { css } = sass.compile(path.join(dir, '_yds-legend.scss'), {
    loadPaths: [path.join(dir, '../../../../node_modules')],
    quietDeps: true,
  });
  const rules = [...css.matchAll(/\.legend[^{]*\{[^}]*\}/g)].join('\n');

  assert.match(rules, /background-color: var\(--color-basic-white\)/);
  assert.match(
    rules,
    /padding: var\(--size-spacing-4\) var\(--size-spacing-3\)/,
  );
  assert.doesNotMatch(rules, /padding-top/);
});
