/**
 * Pins the Event Calendar Event item to the spec in
 * yalesites-org/YaleSites-Internal#2266: list and in-day variants, reuse of
 * the Eyebrow label and Text link atoms, tokens only, and one story per
 * state. Run with:
 *   node --test components/02-molecules/event-calendar/event-item/event-item.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { parse } from 'postcss';
import * as sass from 'sass';

const dir = path.dirname(fileURLToPath(import.meta.url));
const read = (f) => fs.readFileSync(path.join(dir, f), 'utf8');
const twig = read('yds-event-item.twig');
const scss = read('_yds-event-item.scss');
const stories = read('event-item.stories.js');
const mdx = read('event-item.mdx');

test('reuses the Eyebrow label and Text link atoms', () => {
  assert.match(
    twig,
    /@atoms\/event-calendar\/eyebrow-label\/yds-eyebrow-label\.twig/,
  );
  assert.match(twig, /@atoms\/controls\/text-link\/yds-text-link\.twig/);
});

test('variant prop is list or in-day, defaulting to list', () => {
  assert.match(twig, /event_item__variant == 'in-day' \? 'in-day' : 'list'/);
  assert.match(twig, /data-event-item-variant/);
});

test('the " | " separator is only between a time and a place that both exist', () => {
  assert.match(twig, /event_item__when_parts\|join\(' \| '\)/);
  assert.match(twig, /if event_item__place/);
  assert.match(twig, /if event_item__time/);
});

test('speaker shows only when set; in-day keeps category and speaker as hidden text', () => {
  assert.match(twig, /if event_item__speaker/);
  assert.match(twig, /bem\('hidden'/);
  assert.match(twig, /Past event\./);
});

test('today leads the eyebrow and past says "past event"', () => {
  assert.match(twig, /merge\(\['today'\]\)/);
  assert.match(twig, /merge\(\['past event'\]\)/);
  assert.ok(
    twig.indexOf("merge(['today'])") < twig.indexOf("merge(['past event'])"),
  );
});

test('states are data attributes; styles use tokens only', () => {
  ['past', 'today', 'hover', 'focus'].forEach((s) => {
    assert.match(twig, new RegExp(`data-event-item-${s}`));
  });
  assert.doesNotMatch(scss.replace(/\/\/.*$/gm, ''), /#[0-9a-fA-F]{3,8}\b/);
  assert.match(scss, /--color-blue-medium/);
  assert.match(scss, /--color-gray-600/);
  assert.match(scss, /prefers-reduced-motion: reduce/);
});

// The month grid is white on every section theme, but a section sets its own
// link colors, white on the dark ones. In-day titles must not pick those up.
test('in-day titles keep the title color when hovered, visited or cut off', () => {
  const file = path.join(dir, '_yds-event-item.scss');
  const root = path.resolve(dir, '../../../..');
  const { css } = sass.compileString(scss, {
    loadPaths: [root, path.join(root, 'node_modules')],
    url: pathToFileURL(file),
    quietDeps: true,
    logger: sass.Logger.silent,
  });
  const declared = (subject) => {
    const found = {};
    parse(css).walkRules((rule) => {
      if (rule.selector.endsWith(subject) && /in-day/.test(rule.selector)) {
        found.selector = rule.selector;
        rule.walkDecls((decl) => {
          found[decl.prop] = decl.value;
        });
      }
    });
    return found;
  };

  const link = declared('.event-item__title .link[data-link-style]');
  // The layout's section-theme rule for `.link` counts four classes and
  // attributes, so a tie would lose to it on source order.
  assert.ok(link.selector.match(/\.[\w-]+|\[[^\]]*\]/g).length > 4);
  [
    '--color-link-hover',
    '--color-link-visited-base',
    '--color-link-visited-hover',
  ].forEach((prop) => {
    assert.equal(link[prop], 'var(--event-item-title-color)', prop);
  });
  // The ellipsis takes its color from the clamped box, not from the link.
  assert.equal(
    declared('.event-item__title').color,
    'var(--event-item-title-color)',
  );
});

test('every state in the spec has a story, in both variants', () => {
  [
    'Upcoming',
    'Past',
    'Today',
    'Hover',
    'Focus',
    'NoPlace',
    'NoSpeaker',
    'LongTitle',
  ].forEach((s) => {
    assert.match(stories, new RegExp(`export const ${s} =`));
    assert.match(stories, new RegExp(`export const ${s}InDay =`));
    assert.match(mdx, new RegExp(`Stories\\.${s}\\}`));
  });
  assert.match(stories, /export const Playground/);
});
