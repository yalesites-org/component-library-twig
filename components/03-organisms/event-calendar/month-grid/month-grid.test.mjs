/**
 * Pins the Full month grid of the Event Calendar (the Month grid organism in
 * yalesites-org/YaleSites-Internal#2029): weekday row, one cell per day, and a
 * multi-day bar drawn once per week that reserves a slot on each day it covers.
 *
 * Renders the real template through the same Twig.js setup Storybook uses.
 *
 * Run with the Node test runner:
 *   node --test components/03-organisms/event-calendar/month-grid/month-grid.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import Twig from 'twig';
import { setupTwig, namespaces } from '../../../_storybook/setup-twig.mjs';

globalThis.document = { location: { hostname: 'localhost' } };
setupTwig(Twig);

const template = Twig.twig({
  path: path.join(
    path.dirname(fileURLToPath(import.meta.url)),
    'yds-month-grid.twig',
  ),
  namespaces,
  async: false,
  rethrow: true,
});

const event = (title) => ({ title, url: '#', time: '4 p.m.', place: 'Room 1' });

const week = (eventsByColumn = {}, bars = []) => ({
  days: [1, 2, 3, 4, 5, 6, 7].map((column) => ({
    number: String(column),
    label: `October ${column}`,
    date: `October ${column}`,
    events: eventsByColumn[column] || [],
  })),
  bars,
});

const bar = (title, start, span) => ({
  title,
  start,
  span,
  url: '#',
  date_range: 'Oct 1–3',
  label_range: 'October 1 to 3',
});

const render = (weeks, data = {}) =>
  template.render({
    month_grid__label: 'October 2026',
    month_grid__weeks: weeks,
    ...data,
  });

const count = (html, pattern) => (html.match(pattern) || []).length;

/** The markup of each day cell wrapper, in column order. */
const cells = (html) => html.split('role="cell"').slice(1);

const reserved = (html) => count(html, /day-cell__item--reserved/g);

test('a labelled table with Monday to Sunday and one cell per day', () => {
  const html = render([week(), week()]);
  assert.match(html, /role="table"[^>]*aria-label="October 2026"/);
  assert.equal(count(html, /role="columnheader"/g), 7);
  assert.equal(cells(html).length, 14);
  assert.match(
    html,
    /Monday[\s\S]*Tuesday[\s\S]*Wednesday[\s\S]*Thursday[\s\S]*Friday[\s\S]*Saturday[\s\S]*Sunday/,
  );
});

test('a multi-day bar is drawn once, in its first day, and spans its days', () => {
  const html = render([week({}, [bar('Workshop', 2, 3)])]);
  assert.equal(count(html, /class="multi-day-bar"/g), 1);
  assert.match(cells(html)[1], /--month-grid-bar-span: 3/);
  assert.match(cells(html)[1], /class="multi-day-bar"/);
  assert.deepEqual(cells(html).map(reserved), [0, 1, 1, 1, 0, 0, 0]);
});

test('overlapping bars stack; bars that do not overlap share a slot', () => {
  const html = render([
    week({}, [bar('A', 1, 3), bar('B', 3, 2), bar('C', 5, 2)]),
  ]);
  assert.match(cells(html)[0], /--month-grid-bar-lane: 0/);
  assert.match(cells(html)[2], /--month-grid-bar-lane: 1/);
  assert.match(cells(html)[4], /--month-grid-bar-lane: 0/);
  assert.deepEqual(cells(html).map(reserved), [1, 1, 2, 2, 1, 1, 0]);
});

test('a reserved slot takes the place of one single event', () => {
  const html = render([
    week({ 2: [event('One'), event('Two')] }, [bar('Workshop', 1, 3)]),
  ]);
  assert.match(cells(html)[1], /One/);
  assert.doesNotMatch(cells(html)[1], /Two/);
  assert.match(cells(html)[1], />1 more event</);
});

test('a bar past the last slot is counted in "more events" on each day', () => {
  const html = render([week({}, [bar('First', 1, 3), bar('Second', 1, 2)])], {
    month_grid__max_events: 1,
  });
  assert.equal(count(html, /class="multi-day-bar"/g), 1);
  assert.match(cells(html)[0], />1 more event</);
  assert.match(cells(html)[1], />1 more event</);
  assert.doesNotMatch(cells(html)[2], /more event/);
});

test('an expanded day shows the bar that had no slot', () => {
  const weeks = [week({}, [bar('First', 1, 2), bar('Second', 1, 2)])];
  weeks[0].days[0].expanded = true;
  const html = render(weeks, { month_grid__max_events: 1 });
  assert.match(cells(html)[0], /Second/);
  assert.match(cells(html)[0], /Show fewer/);
});

test('show place and row height pass down to every day', () => {
  const html = render([week({ 1: [event('One')] })], {
    month_grid__show_place: false,
    month_grid__row_height: 11,
  });
  assert.doesNotMatch(html, /Room 1/);
  assert.equal(count(html, /--day-cell-min-height: 11rem/g), 7);
});

test('an empty lower slot keeps the bar position but hides no event', () => {
  const html = render([
    week({ 4: [event('Four')] }, [bar('A', 1, 3), bar('B', 3, 3)]),
  ]);
  assert.equal(reserved(cells(html)[3]), 2);
  assert.match(cells(html)[3], /Four/);
  assert.doesNotMatch(cells(html)[3], /more event/);
});

test('bars are placed by start day, whatever order they arrive in', () => {
  const html = render([
    week({}, [bar('A', 1, 1), bar('B', 4, 2), bar('C', 1, 3), bar('D', 2, 3)]),
  ]);
  assert.equal(count(html, /class="multi-day-bar"/g), 4);
  assert.doesNotMatch(html, /more event/);
});

test('every bar past the last slot is counted, however many there are', () => {
  const nine = Array.from({ length: 9 }, (_, i) => bar(`Bar ${i}`, 1, 1));
  const html = render([week({}, nine)]);
  assert.equal(count(html, /class="multi-day-bar"/g), 2);
  assert.match(cells(html)[0], />7 more events</);
});

test('the later days of a span name the event for screen readers', () => {
  const data = week({}, [bar('Workshop', 2, 3)]);
  data.days.forEach((day) => Object.assign(day, { label: day.date }));
  const html = render([data]);
  const named = cells(html).map((cell) =>
    cell.includes('Multi-day event continues: Workshop'),
  );
  assert.deepEqual(named, [false, false, true, true, false, false, false]);
});

test('the scrolling box is reachable by keyboard and has a name', () => {
  const html = template.render({ month_grid__weeks: [week()] });
  assert.match(
    html,
    /class="month-grid" role="group" tabindex="0" aria-label="Event calendar"/,
  );
  assert.match(html, /role="table" aria-label="Event calendar"/);
});

test('a past multi-day bar says "past event" to screen readers', () => {
  const past = render([week({}, [{ ...bar('Workshop', 1, 2), past: true }])]);
  assert.match(past, /class="multi-day-bar__label">, past event</);
  assert.doesNotMatch(render([week({}, [bar('Next', 1, 2)])]), /past event/);
});
