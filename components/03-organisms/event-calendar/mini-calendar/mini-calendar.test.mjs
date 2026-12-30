/**
 * Pins the Mini calendar organism of the Compact month with list display
 * (yalesites-org/YaleSites-Internal#1973): weekday row and one button per day
 * on one white surface with the legend below, and a grid that is a single tab
 * stop with arrow, Home and End keys.
 *
 * Renders the real template through the same Twig.js setup Storybook uses and
 * runs the behavior in jsdom. Run with:
 *   node --test components/03-organisms/event-calendar/mini-calendar/mini-calendar.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { JSDOM } from 'jsdom';
import * as sass from 'sass';
import Twig from 'twig';
import { setupTwig, namespaces } from '../../../_storybook/setup-twig.mjs';
import { installOnce } from '../../../_storybook/drupal-once.mjs';

globalThis.document = { location: { hostname: 'localhost' } };
setupTwig(Twig);

const dir = path.dirname(fileURLToPath(import.meta.url));
const template = Twig.twig({
  path: path.join(dir, 'yds-mini-calendar.twig'),
  namespaces,
  async: false,
  rethrow: true,
});

// Two weeks of October 2026: the month starts on a Thursday.
const weeks = (overrides = {}) =>
  [0, 1].map((week) => ({
    days: [1, 2, 3, 4, 5, 6, 7].map((column) => {
      const number = week * 7 + column - 3;
      if (number < 1) {
        return { blank: true };
      }
      return {
        number: String(number),
        label: `October ${number}`,
        ...overrides[number],
      };
    }),
  }));

const render = (data = {}) =>
  template.render({
    mini_calendar__heading: 'October 2026',
    mini_calendar__weeks: weeks(),
    ...data,
  });

const dom = (data) => new JSDOM(render(data)).window.document;

const tabStops = (document) =>
  // The tab stop carries no tabindex until the script runs: Drupal drops "0".
  [...document.querySelectorAll('.day-cell:not([tabindex="-1"])')].map(
    (button) => button.querySelector('.day-number__number').textContent.trim(),
  );

test('a grid labelled by the month with Monday to Sunday and one cell per day', () => {
  const document = dom();
  const grid = document.querySelector('[role="grid"]');

  assert.equal(grid.getAttribute('aria-label'), 'October 2026');
  assert.equal(grid.querySelectorAll('[role="columnheader"]').length, 7);
  assert.equal(grid.querySelectorAll('[role="gridcell"]').length, 14);
  assert.deepEqual(
    [...grid.querySelectorAll('.weekday-header-cell__label')].map((label) =>
      label.textContent.trim(),
    ),
    [
      'Monday',
      'Tuesday',
      'Wednesday',
      'Thursday',
      'Friday',
      'Saturday',
      'Sunday',
    ],
  );
});

test('days outside the month are empty cells with no button', () => {
  const cells = [...dom().querySelectorAll('[role="gridcell"]')];

  assert.deepEqual(
    cells.slice(0, 3).map((cell) => cell.querySelector('button')),
    [null, null, null],
  );
  assert.equal(cells.filter((cell) => cell.querySelector('button')).length, 11);
});

test('the one tab stop is the selected day, else today, else the 1st', () => {
  assert.deepEqual(tabStops(dom()), ['1']);
  assert.deepEqual(
    tabStops(dom({ mini_calendar__weeks: weeks({ 6: { today: true } }) })),
    ['6'],
  );
  assert.deepEqual(
    tabStops(
      dom({
        mini_calendar__weeks: weeks({
          6: { today: true },
          9: { selected: true },
        }),
      }),
    ),
    ['9'],
  );
});

test('the selected day is marked on its grid cell', () => {
  const document = dom({
    mini_calendar__weeks: weeks({ 9: { selected: true } }),
  });
  const selected = document.querySelectorAll('[aria-selected="true"]');

  assert.equal(selected.length, 1);
  assert.match(selected[0].textContent, /October 9/);
});

test('each day is the compact Day cell with its markers', () => {
  const document = dom({
    mini_calendar__weeks: weeks({ 5: { event_count: 4, band: 'start' } }),
  });
  const day = document.querySelectorAll('.day-cell')[4];

  assert.equal(day.getAttribute('data-day-cell-variant'), 'compact');
  assert.equal(day.querySelectorAll('.event-dot').length, 3);
  assert.ok(day.querySelector('.overflow-mark'));
  assert.ok(day.querySelector('.multi-day-band'));
});

test('the weekday row, days and legend share the surface; the header does not', () => {
  const document = dom();
  const surface = document.querySelector('.mini-calendar__surface');

  assert.ok(surface.querySelector('[role="grid"]'));
  assert.ok(surface.querySelector('.legend[data-legend-display="compact"]'));
  assert.equal(surface.querySelector('.month-header'), null);
});

test('the surface paints white and the legend follows the grid', () => {
  const { css } = sass.compile(path.join(dir, '_yds-mini-calendar.scss'), {
    loadPaths: [path.join(dir, '../../../../node_modules')],
    quietDeps: true,
  });
  const rule = css.match(/\.mini-calendar__surface \{[^}]*\}/)[0];
  const legend = dom().querySelector('.legend');

  assert.match(rule, /background-color: var\(--color-basic-white\)/);
  assert.equal(legend.previousElementSibling.getAttribute('role'), 'grid');
});

test('without a month, the heading and the grid share one name', () => {
  const document = dom({ mini_calendar__heading: '' });

  assert.equal(
    document.querySelector('.month-header__heading').textContent.trim(),
    'Event calendar',
  );
  assert.equal(
    document.querySelector('[role="grid"]').getAttribute('aria-label'),
    'Event calendar',
  );
});

const run = (data) => {
  const jsdom = new JSDOM(render(data), { runScripts: 'outside-only' });
  const { window } = jsdom;
  window.Drupal = { behaviors: {} };
  installOnce(jsdom.getInternalVMContext());
  window.eval(fs.readFileSync(path.join(dir, 'yds-mini-calendar.js'), 'utf8'));
  window.Drupal.behaviors.miniCalendar.attach(window.document);

  const { document } = window;
  const days = [...document.querySelectorAll('.day-cell')];
  // Returns false when the script kept the browser from acting on the key.
  const press = (key, modifiers) =>
    document.activeElement.dispatchEvent(
      new window.KeyboardEvent('keydown', {
        key,
        bubbles: true,
        cancelable: true,
        ...modifiers,
      }),
    );
  const focused = () =>
    Number(
      document.activeElement.querySelector('.day-number__number').textContent,
    );
  const day = (number) => days[number - 1];

  return { document, press, focused, day };
};

test('arrows move by day and week, and the tab stop follows focus', () => {
  const { document, press, focused, day } = run();

  day(1).focus();
  press('ArrowRight');
  assert.equal(focused(), 2);
  press('ArrowDown');
  assert.equal(focused(), 9);
  press('ArrowUp');
  press('ArrowLeft');
  assert.equal(focused(), 1);
  press('ArrowRight');
  assert.deepEqual(tabStops(document), ['2']);
});

test('focus stays put at the first and last day of the month', () => {
  const { press, focused, day } = run();

  day(1).focus();
  assert.equal(press('ArrowLeft'), false, 'the page must not scroll');
  press('ArrowUp');
  assert.equal(focused(), 1);
  day(11).focus();
  press('ArrowRight');
  press('ArrowDown');
  assert.equal(focused(), 11);
});

test('Home and End go to the start and end of the week', () => {
  const { press, focused, day } = run();

  day(7).focus();
  press('Home');
  assert.equal(focused(), 5);
  press('End');
  assert.equal(focused(), 11);
  day(2).focus();
  press('Home');
  assert.equal(focused(), 1);
});

test('clicking a day moves the tab stop to it', () => {
  const { document, day } = run();

  day(4).click();
  assert.deepEqual(tabStops(document), ['4']);
});

test('keys held with a modifier stay with the browser', () => {
  const { press, focused, day } = run();

  day(2).focus();
  ['altKey', 'ctrlKey', 'metaKey', 'shiftKey'].forEach((modifier) => {
    assert.equal(press('ArrowLeft', { [modifier]: true }), true, modifier);
  });
  assert.equal(focused(), 2);
});
