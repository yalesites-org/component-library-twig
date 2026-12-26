/**
 * Pins the Event Calendar No-results panel to the spec in
 * yalesites-org/YaleSites-Internal#2268: fixed heading, month-aware text, a
 * Clear search Button reused from the Views block. Run with:
 *   node --test components/02-molecules/event-calendar/no-results-panel/no-results-panel.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = path.dirname(fileURLToPath(import.meta.url));
const read = (f) => fs.readFileSync(path.join(dir, f), 'utf8');
const twig = read('yds-no-results-panel.twig');
const scssFull = read('_yds-no-results-panel.scss');
// The part's own rule, up to its first nested rule. Inner elements may reset
// their own margins; the part itself never sets outer margin or width.
const scss = scssFull.split(/\n {2}(?:&|\.|@)/)[0];
const stories = read('no-results-panel.stories.js');

test('uses the spec heading and text', () => {
  assert.match(twig, /No events match your search/);
  assert.match(
    twig,
    /Try a different word, or remove a filter\. Clear your search to see every event in/,
  );
});

test('the month is a prop', () => {
  assert.match(twig, /no_results_panel__month/);
});

test('reuses the Views block button (the CTA) for Clear search', () => {
  assert.match(twig, /@atoms\/controls\/cta\/yds-cta\.twig/);
  assert.match(twig, /Clear search/);
});

test('uses tokens only: no hex values, no margin or width on the panel', () => {
  assert.doesNotMatch(scssFull, /#[0-9a-fA-F]{3,8}\b(?!\))/);
  assert.doesNotMatch(scss, /^\s*(margin|width)\s*:/m);
});

test('a story and a Playground', () => {
  ['Playground', 'Default'].forEach((name) => {
    assert.match(stories, new RegExp(`export const ${name} =`), name);
  });
  assert.match(stories, /title: 'Molecules\/Event Calendar\/No-results panel'/);
});
