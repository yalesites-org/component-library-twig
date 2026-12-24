/**
 * Sizing rules for the phone and tablet menu (YaleSites-Internal#2643).
 *
 *   node --test components/03-organisms/site-header/site-header-mobile-menu.test.mjs
 *
 * These read the SCSS source. Each rule here compiles and looks right on a
 * desktop browser when it is missing, and only fails on a real phone.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) =>
  readFileSync(new URL(path, import.meta.url), 'utf8').replace(/\/\/.*$/gm, '');

const header = read('./_yds-site-header.scss');
const utilityNav = read('../menu/utility-nav/_yds-utility-nav.scss');

test('the menu is sized to the visible screen, with 100vh as the fallback', () => {
  assert.match(
    header,
    /max-height: calc\(100vh - var\(--header-height-mobile\)\);\s*max-height: calc\(100dvh - var\(--header-height-mobile\)\);/,
  );
  assert.match(header, /padding-bottom: env\(safe-area-inset-bottom, 0\);/);
});

test('a focus header menu never grows past the space under the header bar', () => {
  assert.match(
    header,
    /min-height: min\(var\(--header-height-mobile\), var\(--focus-menu-space\)\);\s*max-height: var\(--focus-menu-space\);/,
  );
});

test('the search field is 16px on phones and tablets, so iPhones do not zoom', () => {
  const search = utilityNav.match(/^\.utility-nav__search \{([\s\S]*?)\n\}/m);
  assert.ok(search, '.utility-nav__search block not found');
  assert.match(
    search[1],
    /@media \(max-width: tokens\.\$break-mobile-max\) \{\s*font-size: var\(--font-size-16\);/,
  );
  assert.doesNotMatch(search[1], /text-align: center/);
});
