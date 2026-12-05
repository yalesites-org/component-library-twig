/**
 * Guards the calendar's month-navigation request against alias shadowing.
 *
 * A node URL alias beats a module route on the same path, so the request must
 * not target a page-like path such as /events-calendar, and it must name a
 * wrapper so core's insert command has a target.
 *
 * Run with: node --test components/03-organisms/calendar/calendar-ajax-path.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const dir = path.dirname(fileURLToPath(import.meta.url));
const script = readFileSync(path.join(dir, 'yds-calendar.js'), 'utf8');
const call = script.match(/Drupal\.ajax\(\{[\s\S]*?\}\)\.execute\(\);/);

test('month navigation posts to the reserved AJAX path', () => {
  assert.ok(call, 'Drupal.ajax call not found');
  assert.match(call[0], /url: '\/ys-views-basic\/ajax\/events-calendar'/);
  assert.doesNotMatch(call[0], /url: '\/events-calendar'/);
});

test('month navigation passes the calendar wrapper explicitly', () => {
  assert.match(call[0], /wrapper: wrapper\.id/);
});
