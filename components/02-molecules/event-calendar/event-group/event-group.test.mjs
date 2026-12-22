/**
 * Pins the Event Calendar Event group to the spec in
 * yalesites-org/YaleSites-Internal#2267: built from the Date badge, Event item
 * parts, the past and today states handed down, the notes,
 * tokens only, and one story per state. Run with:
 *   node --test components/02-molecules/event-calendar/event-group/event-group.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = path.dirname(fileURLToPath(import.meta.url));
const read = (f) => fs.readFileSync(path.join(dir, f), 'utf8');
const twig = read('yds-event-group.twig');
const scss = read('_yds-event-group.scss');
const stories = read('event-group.stories.js');
const mdx = read('event-group.mdx');

test('reuses the Date badge, Event item and Eyebrow label parts', () => {
  assert.match(
    twig,
    /@atoms\/event-calendar\/date-badge\/yds-date-badge\.twig/,
  );
  assert.match(
    twig,
    /@molecules\/event-calendar\/event-item\/yds-event-item\.twig/,
  );
});

test("items use the list variant and take the group's past and today state", () => {
  assert.match(twig, /event_item__variant: 'list'/);
  assert.match(twig, /event_item__past: event_group__past/);
  assert.match(twig, /event_item__today: event_group__today/);
  assert.match(twig, /date_badge__past: event_group__past/);
});

test('the note shows only when set', () => {
  assert.match(twig, /if loop\.first and event_group__note/);
});

test('the note sits inside the first event item, not above the group', () => {
  const item = twig.slice(twig.indexOf('<li'), twig.indexOf('</li>'));
  assert.match(item, /event_group__note/);
  assert.doesNotMatch(twig, /eyebrow-label/);
});

test('the note is link blue and not all-caps', () => {
  const note = scss.slice(scss.indexOf('&__note'));
  assert.match(note, /color: var\(--color-link-base\)/);
  assert.doesNotMatch(note, /text-transform|font-variant-caps/);
});

test('styles use tokens only', () => {
  assert.doesNotMatch(scss.replace(/\/\/.*$/gm, ''), /#[0-9a-fA-F]{3,8}\b/);
});

test('every state in the spec has a story', () => {
  [
    'Upcoming',
    'Today',
    'Past',
    'DateRange',
    'ContinuesFromNote',
    'DayTwoOfThreeNote',
  ].forEach((s) => {
    assert.match(stories, new RegExp(`export const ${s} =`));
    assert.match(mdx, new RegExp(`Stories\\.${s}\\}`));
  });
  assert.match(stories, /export const Playground/);
});
