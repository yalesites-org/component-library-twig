/**
 * Pins the Event Calendar Calendar toolbar to the spec in
 * yalesites-org/YaleSites-Internal#2267: reuse of the Text link atom, the
 * count wording, no Jump link on today's month, tokens only, and one story per
 * state. Run with:
 *   node --test components/02-molecules/event-calendar/calendar-toolbar/calendar-toolbar.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = path.dirname(fileURLToPath(import.meta.url));
const read = (f) => fs.readFileSync(path.join(dir, f), 'utf8');
const twig = read('yds-calendar-toolbar.twig');
const scss = read('_yds-calendar-toolbar.scss');
const stories = read('calendar-toolbar.stories.js');
const mdx = read('calendar-toolbar.mdx');

test('reuses the Text link atom for Jump to today', () => {
  assert.match(twig, /@atoms\/controls\/text-link\/yds-text-link\.twig/);
  assert.match(twig, /Jump to today/);
  assert.match(twig, /data-calendar-toolbar-action': 'jump-to-today'/);
});

test("there is no Jump link on today's month", () => {
  assert.match(twig, /if not calendar_toolbar__today_month/);
});

test('count wording: singular, plural and past', () => {
  assert.match(twig, /count == 1 \? 'event' : 'events'/);
  assert.match(twig, /'past '/);
  assert.match(twig, /' in ' ~ calendar_toolbar__month/);
});

test('styles use tokens only and keep a 44px target', () => {
  assert.doesNotMatch(scss.replace(/\/\/.*$/gm, ''), /#[0-9a-fA-F]{3,8}\b/);
  assert.match(scss, /2\.75rem/);
});

test('every state in the spec has a story', () => {
  ['OnTodaysMonth', 'OtherMonth', 'PastMonth'].forEach((s) => {
    assert.match(stories, new RegExp(`export const ${s} =`));
    assert.match(mdx, new RegExp(`Stories\\.${s}\\}`));
  });
  assert.match(stories, /export const Playground/);
});
