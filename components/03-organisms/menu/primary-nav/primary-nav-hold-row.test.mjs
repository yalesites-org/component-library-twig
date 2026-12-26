/**
 * Opening a second section must not throw the tapped row off screen
 * (YaleSites-Internal#2643).
 *
 *   node --test components/03-organisms/menu/primary-nav/primary-nav-hold-row.test.mjs
 *
 * Only one section stays open, so opening the second collapses the first. In
 * the phone and tablet menu that section sits above the tapped row, and its
 * collapse pulled the row out of the panel. The behavior scrolls the panel by
 * the same amount on every frame until the collapse ends.
 *
 * It must also stop. The closing menu's `fade-out` animation has
 * `animation-fill-mode: forwards`, so `getAnimations()` still lists it after it
 * finishes. Waiting for an empty list pins the panel for good and the visitor
 * can no longer scroll the menu.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const behaviorSource = read('./yds-primary-nav.js');
const onceSource = readFileSync(
  new URL(import.meta.resolve('@drupal/once')),
  'utf8',
).replace(/^export default once;\s*$/m, 'window.once = once;');

const OPEN_HEIGHT = 1000;
const SECOND_ROW_TOP = 60;

/**
 * Attaches the behavior to a two-section menu with a scripted collapse.
 *
 * @returns {object} the page parts and a `frame()` that advances the collapse.
 */
const buildMenu = () => {
  const { window } = new JSDOM(
    `<div class="site-header__menu-wrapper"><nav class="primary-nav"><ul>
      <li><button class="primary-nav__toggle--level-0" aria-expanded="false"></button><ul></ul></li>
      <li><button class="primary-nav__toggle--level-0" aria-expanded="false"></button><ul></ul></li>
    </ul></nav></div>`,
    { runScripts: 'outside-only' },
  );
  const { document } = window;
  const panel = document.querySelector('.site-header__menu-wrapper');
  const [first, second] = document.querySelectorAll('button');
  let height = 0;
  let playState = 'finished';
  let queued = new Map();
  let nextId = 1;

  window.requestAnimationFrame = (callback) => {
    queued.set(nextId, callback);
    nextId += 1;
    return nextId - 1;
  };
  window.cancelAnimationFrame = (id) => queued.delete(id);
  // Always one entry: the filled animation outlives its own end.
  document.querySelectorAll('ul ul').forEach((menu) => {
    Object.assign(menu, { getAnimations: () => [{ playState }] });
  });
  second.getBoundingClientRect = () => ({
    top: SECOND_ROW_TOP + height - panel.scrollTop,
  });

  window.eval(onceSource);
  window.eval('window.Drupal = { behaviors: {} };');
  window.eval(behaviorSource);
  window.Drupal.behaviors.primaryNav.attach(document);

  return {
    window,
    panel,
    first,
    second,
    openFirst: () => {
      first.click();
      height = OPEN_HEIGHT;
    },
    startCollapse: () => {
      playState = 'running';
    },
    frame: (newHeight, newState = 'running') => {
      height = newHeight;
      playState = newState;
      const callbacks = [...queued.values()];
      queued = new Map();
      callbacks.forEach((callback) => callback());
    },
    isHolding: () => queued.size > 0,
  };
};

test('the tapped row stays put while the section above it collapses', () => {
  const menu = buildMenu();
  menu.openFirst();
  menu.panel.scrollTop = 900;
  const { top } = menu.second.getBoundingClientRect();

  menu.startCollapse();
  menu.second.click();

  [800, 400, 200].forEach((height) => {
    menu.frame(height);
    assert.equal(menu.second.getBoundingClientRect().top, top);
  });
  assert.equal(menu.second.getAttribute('aria-expanded'), 'true');
  assert.equal(menu.first.getAttribute('aria-expanded'), 'false');
});

test('the menu scrolls freely once the collapse has finished', () => {
  const menu = buildMenu();
  menu.openFirst();
  menu.panel.scrollTop = 900;
  menu.startCollapse();
  menu.second.click();
  menu.frame(200, 'finished');

  assert.equal(menu.isHolding(), false);
});

test('a visitor who scrolls during the collapse takes over', () => {
  ['touchstart', 'wheel'].forEach((type) => {
    const menu = buildMenu();
    menu.openFirst();
    menu.panel.scrollTop = 900;
    menu.startCollapse();
    menu.second.click();
    assert.equal(menu.isHolding(), true);

    menu.panel.dispatchEvent(new menu.window.Event(type));
    assert.equal(menu.isHolding(), false, type);
  });
});

test('opening the first section does not scroll the menu', () => {
  const menu = buildMenu();
  menu.panel.scrollTop = 25;
  menu.startCollapse();
  menu.second.click();

  assert.equal(menu.panel.scrollTop, 25);
  assert.equal(menu.isHolding(), false);
});
