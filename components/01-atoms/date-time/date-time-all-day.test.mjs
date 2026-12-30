/**
 * Guards the "All day" label on all-day events.
 *
 * A multi-day all-day event already shows how long it runs in its date range,
 * so "All day" after that range makes it read like a single day. Only a
 * single-day all-day event keeps the label.
 *
 * This renders the real template with twig.js, using the same extensions and
 * namespaces as Storybook (`components/_storybook/setup-twig.mjs`).
 *
 * Run with the Node test runner (no extra dependency):
 *   node --test components/01-atoms/date-time/date-time-all-day.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Twig from 'twig';
import { setupTwig, namespaces } from '../../_storybook/setup-twig.mjs';

// Drupal passes UNIX timestamps and twig.js formats them in the process's
// timezone, so pin the one YaleSites sites use.
process.env.TZ = 'America/New_York';

const componentDir = path.dirname(fileURLToPath(import.meta.url));

setupTwig(Twig);
Twig.cache(false);

// Sat Feb 27, 2027 at 12:00 am Eastern, and the end of the same day.
const feb27Start = 1803704400;
const feb27End = feb27Start + 86340;
// Sat Mar 6, 2027 at 11:59 pm Eastern.
const mar6End = feb27Start + 7 * 86400 + 86340;

/** Renders the date-time atom and returns the text inside its <time>. */
const renderText = (variables) => {
  const html = Twig.twig({
    path: path.join(componentDir, 'yds-date-time.twig'),
    namespaces,
    async: false,
    rethrow: true,
  }).render(variables);

  return html.match(/<time[^>]*>([^<]*)<\/time>/)[1];
};

test('a single-day all-day event keeps "All day"', () => {
  assert.equal(
    renderText({
      date_time__start: feb27Start,
      date_time__end: feb27End,
      date_time__all_day: true,
    }),
    'February 27, 2027 All day',
  );
});

test('a multi-day all-day event shows only its date range', () => {
  assert.equal(
    renderText({
      date_time__start: feb27Start,
      date_time__end: mar6End,
      date_time__all_day: true,
    }),
    'February 27, 2027—March 6, 2027',
  );
});

test('a single-day Localist all-day event keeps "All day"', () => {
  assert.equal(
    renderText({
      date_time__start: feb27Start,
      date_time__end: feb27End,
      date_time__format_override: 'format__localist_all_day',
    }),
    'Sat Feb 27, 2027 All day',
  );
});

test('a multi-day Localist all-day event shows only its date range', () => {
  assert.equal(
    renderText({
      date_time__start: feb27Start,
      date_time__end: mar6End,
      date_time__format_override: 'format__localist_all_day',
    }),
    'Sat Feb 27, 2027—Sat Mar 6, 2027',
  );
});
