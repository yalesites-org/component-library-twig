/**
 * The open mobile menu must hold the page still (YaleSites-Internal#2296).
 *
 *   node --test components/03-organisms/site-header/site-header-scroll-lock.test.mjs
 *
 * Below the mobile breakpoint html and body are both `overflow-x: hidden`, so
 * body scrolls the page and the viewport keeps a scroll range of its own (from
 * absolutely positioned elements that escape body's clip). Locking body alone
 * let a scroll past the end of the open menu move the viewport at 200% and
 * 400% zoom, which slid the menu off screen under the gray overlay. These read
 * the SCSS source, because a dropped `html` selector or overscroll rule still
 * compiles and looks fine until someone zooms in.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) =>
  readFileSync(new URL(path, import.meta.url), 'utf8').replace(/\/\/.*$/gm, '');

test('the frozen page locks html as well as body below the breakpoint', () => {
  const source = read('../../04-page-layouts/page-layouts.scss');
  assert.match(
    source,
    /^html:has\(> body\[data-body-frozen\]\),\nbody\[data-body-frozen\] \{\s*@media \(max-width: tokens\.\$break-mobile-max\) \{\s*overflow: hidden;\s*\}\s*\}/m,
  );
});

test('a scroll past the end of the open menu does not chain to the page', () => {
  const source = read('./_yds-site-header.scss');
  const block = source.match(/^\.site-header__menu-wrapper \{([\s\S]*?)\n\}/m);
  assert.ok(block, '.site-header__menu-wrapper block not found');
  assert.match(block[1], /^\s+overscroll-behavior-y: contain;$/m);
});
