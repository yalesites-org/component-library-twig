/**
 * Pins the Event Calendar Empty month message to the spec in
 * yalesites-org/YaleSites-Internal#2268: polite live region, optional
 * next-event link, a story per state. Run with:
 *   node --test components/02-molecules/event-calendar/empty-month-message/empty-month-message.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = path.dirname(fileURLToPath(import.meta.url));
const read = (f) => fs.readFileSync(path.join(dir, f), 'utf8');
const twig = read('yds-empty-month-message.twig');
const scssFull = read('_yds-empty-month-message.scss');
// The part's own rule, up to its first nested rule. Inner elements may reset
// their own margins; the part itself never sets outer margin or width.
const scss = scssFull.split(/\n {2}(?:&|\.|@)/)[0];
const stories = read('empty-month-message.stories.js');

test('uses the spec wording', () => {
  assert.match(twig, /No events are scheduled in/);
  assert.match(twig, /Jump to the next event, /);
});

test('is a polite live region', () => {
  assert.match(twig, /'aria-live': 'polite'/);
  assert.match(twig, /'role': 'status'/);
});

test('the next-event link shows only when there is a next event', () => {
  assert.match(twig, /empty_month_message__next_label/);
  assert.match(twig, /@atoms\/controls\/text-link\/yds-text-link\.twig/);
});

test('paints Gray 100 with Gray 700 text from tokens', () => {
  assert.match(scssFull, /--color-gray-100/);
  assert.match(scssFull, /--color-gray-700/);
  assert.doesNotMatch(scssFull, /#[0-9a-fA-F]{3,8}\b(?!\))/);
  assert.doesNotMatch(scss, /^\s*(margin|width)\s*:/m);
});

test('a story per state plus a Playground', () => {
  ['Playground', 'WithNextEvent', 'NoFutureEvents'].forEach((name) => {
    assert.match(stories, new RegExp(`export const ${name} =`), name);
  });
  assert.match(
    stories,
    /title: 'Molecules\/Event Calendar\/Empty month message'/,
  );
});
