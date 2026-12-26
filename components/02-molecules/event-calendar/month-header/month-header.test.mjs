/**
 * Pins the Event Calendar Month header to the spec in
 * yalesites-org/YaleSites-Internal#2267: reuse of the Icon button atom, a
 * polite live region on the heading, the past and boundary states, tokens
 * only, and one story per state. Run with:
 *   node --test components/02-molecules/event-calendar/month-header/month-header.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = path.dirname(fileURLToPath(import.meta.url));
const read = (f) => fs.readFileSync(path.join(dir, f), 'utf8');
const twig = read('yds-month-header.twig');
const scss = read('_yds-month-header.scss');
const stories = read('month-header.stories.js');
const mdx = read('month-header.mdx');

test('reuses the Icon button atom for both buttons', () => {
  const uses = twig.match(
    /@atoms\/controls\/icon-button\/yds-icon-button\.twig/g,
  );
  assert.equal(uses.length, 2);
});

test('the heading is a polite live region', () => {
  assert.match(twig, /aria-live="polite"/);
});

test('past month adds the history icon; the arrows disable at the edges', () => {
  assert.match(twig, /clock-rotate-left/);
  assert.match(twig, /icon_button__disabled: month_header__prev_disabled/);
  assert.match(twig, /icon_button__disabled: month_header__next_disabled/);
});

test('styles use tokens only', () => {
  assert.doesNotMatch(scss.replace(/\/\/.*$/gm, ''), /#[0-9a-fA-F]{3,8}\b/);
  assert.match(scss, /--font-families-yalenew/);
});

test('every state in the spec has a story', () => {
  ['Current', 'PastMonth', 'FirstMonth', 'LastMonth'].forEach((s) => {
    assert.match(stories, new RegExp(`export const ${s} =`));
    assert.match(mdx, new RegExp(`Stories\\.${s}\\}`));
  });
  assert.match(stories, /export const Playground/);
});

test('the heading is regular weight, not bold', () => {
  assert.match(scss, /font-weight: var\(--font-weights-yalenew-roman\)/);
  assert.doesNotMatch(scss, /yalenew-bold/);
});
