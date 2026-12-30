/**
 * Pins the Event Calendar Day cell to the spec in
 * yalesites-org/YaleSites-Internal#2266: grid and compact variants built from
 * the day atoms and the Event item, the "N more events" rules, tokens only,
 * and one story per state. Run with:
 *   node --test components/02-molecules/event-calendar/day-cell/day-cell.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = path.dirname(fileURLToPath(import.meta.url));
const read = (f) => fs.readFileSync(path.join(dir, f), 'utf8');
const twig = read('yds-day-cell.twig');
const scss = read('_yds-day-cell.scss');
const stories = read('day-cell.stories.js');
const mdx = read('day-cell.mdx');

test('composes the existing atoms and the Event item instead of copying them', () => {
  [
    '@atoms/event-calendar/day-number/yds-day-number.twig',
    '@atoms/event-calendar/event-dot/yds-event-dot.twig',
    '@atoms/event-calendar/overflow-mark/yds-overflow-mark.twig',
    '@atoms/event-calendar/multi-day-band/yds-multi-day-band.twig',
    '@atoms/event-calendar/multi-day-bar/yds-multi-day-bar.twig',
    '@molecules/event-calendar/event-item/yds-event-item.twig',
  ].forEach((part) => {
    assert.ok(twig.includes(part), part);
  });
});

test('grid uses Day number 32 and compact uses 36', () => {
  assert.match(twig, /day_number__size: '32'/);
  assert.match(twig, /day_number__size: '36'/);
});

test('"N more events" is singular for one and plural from two, with the date in its name', () => {
  assert.match(twig, /hidden_count == 1 \? '1 more event'/);
  assert.match(twig, /' more events'/);
  assert.match(
    twig,
    /aria-label="\{\{ day_cell__more_text \}\} on \{\{ day_cell__date \}\}"/,
  );
});

test('the button expands in place: aria-expanded, "Show fewer" when open', () => {
  assert.match(twig, /aria-expanded="true">Show fewer/);
  assert.match(twig, /aria-expanded="false"/);
});

test('a Multi-day bar takes one event slot', () => {
  assert.match(twig, /day_cell__max - day_cell__bars_list\|length/);
});

test('compact shows at most three dots, then the Overflow mark', () => {
  assert.match(twig, /min\(day_cell__event_count, 3\)/);
  assert.match(twig, /day_cell__event_count > 3/);
});

test('the grid day keeps its height; states are data attributes; tokens only', () => {
  assert.match(scss, /min-height: var\(--day-cell-min-height\)/);
  [
    'today',
    'selected',
    'past',
    'other-month',
    'pointed-at',
    'expanded',
  ].forEach((s) => {
    assert.match(twig, new RegExp(`data-day-cell-${s}`));
  });
  assert.match(scss, /data-day-cell-pointed-at='true'[\s\S]*--color-blue-soft/);
  assert.doesNotMatch(scss.replace(/\/\/.*$/gm, ''), /#[0-9a-fA-F]{3,8}\b/);
});

test('every state in the spec has a story', () => {
  [
    'GridHasEvents',
    'GridMoreEvents',
    'GridOneMoreEvent',
    'GridEmpty',
    'GridToday',
    'GridPast',
    'GridOtherMonth',
    'GridPointedAtSpan',
    'GridExpanded',
    'CompactHasEvents',
    'CompactToday',
    'CompactSelected',
    'CompactPast',
    'CompactOtherMonth',
    'CompactEmpty',
    'CompactPointedAtSpan',
    'Playground',
  ].forEach((s) => {
    assert.match(stories, new RegExp(`export const ${s} =`));
  });
  assert.match(mdx, /Stories\.GridExpanded\}/);
});

// yalesites-org/YaleSites-Internal#1973: only the grid cell pins the number to
// the left; the compact day button centers it over its dots.
test('only the grid variant moves the Day number off center', async () => {
  const sass = await import('sass');
  const { css } = sass.compile(path.join(dir, '_yds-day-cell.scss'), {
    loadPaths: [path.join(dir, '../../../../node_modules')],
    quietDeps: true,
  });
  const rules = [...css.matchAll(/([^{}]+)\{[^}]*align-self: flex-start/g)]
    .map((match) => match[1].trim())
    .filter((selector) => selector.includes('.day-number'));

  assert.deepEqual(rules, [
    '.day-cell[data-day-cell-variant=grid] .day-number',
  ]);
});
