/**
 * Pins the Event Calendar Results bar to the spec in
 * yalesites-org/YaleSites-Internal#2268: summary, query and filters in one
 * line, a Clear search text link, singular wording for one match, a story for
 * each state. Run with:
 *   node --test components/02-molecules/event-calendar/results-bar/results-bar.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = path.dirname(fileURLToPath(import.meta.url));
const read = (f) => fs.readFileSync(path.join(dir, f), 'utf8');
const twig = read('yds-results-bar.twig');
const scssFull = read('_yds-results-bar.scss');
// The part's own rule, up to its first nested rule. Inner elements may reset
// their own margins; the part itself never sets outer margin or width.
const scss = scssFull.split(/\n {2}(?:&|\.|@)/)[0];
const stories = read('results-bar.stories.js');

test('summary wording covers one, many and zero matches', () => {
  assert.match(twig, /1 event matches your search/);
  assert.match(twig, /events match your search/);
});

test('the query and filters share one line, joined with a pipe', () => {
  assert.match(twig, /Search: “/);
  assert.match(twig, /join\(' \| '\)/);
});

test('Clear search reuses the Text link atom', () => {
  assert.match(twig, /@atoms\/controls\/text-link\/yds-text-link\.twig/);
  assert.match(twig, /Clear search/);
});

test('paints a Gray 100 bar from tokens, no margin or width', () => {
  assert.match(scssFull, /--color-gray-100/);
  assert.doesNotMatch(scssFull, /#[0-9a-fA-F]{3,8}\b(?!\))/);
  assert.doesNotMatch(scss, /^\s*(margin|width)\s*:/m);
});

test('a story for every state plus a Playground', () => {
  ['Playground', 'OneMatch', 'ManyMatches', 'NoMatches'].forEach((name) => {
    assert.match(stories, new RegExp(`export const ${name} =`), name);
  });
  assert.match(stories, /title: 'Molecules\/Event Calendar\/Results bar'/);
});
