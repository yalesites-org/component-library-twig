/**
 * Pins the Icon button atom built for the Event Calendar Month header
 * (yalesites-org/YaleSites-Internal#2267): an accessible name, a hidden icon,
 * a native disabled state, tokens only, and one story per state. Run with:
 *   node --test components/01-atoms/controls/icon-button/icon-button.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = path.dirname(fileURLToPath(import.meta.url));
const read = (f) => fs.readFileSync(path.join(dir, f), 'utf8');
const twig = read('yds-icon-button.twig');
const scss = read('_yds-icon-button.scss');
const stories = read('icon-button.stories.js');
const mdx = read('icon-button.mdx');

test('the label is the accessible name and the icon is hidden', () => {
  assert.match(twig, /'aria-label': icon_button__label/);
  assert.match(twig, /fa_icon__decorative: true/);
});

test('disabled is the native attribute', () => {
  assert.match(twig, /'disabled': 'disabled'/);
});

test('states are data attributes; styles use tokens only at a 44px target', () => {
  ['hover', 'focus'].forEach((s) => {
    assert.match(twig, new RegExp(`data-icon-button-${s}`));
  });
  assert.doesNotMatch(scss.replace(/\/\/.*$/gm, ''), /#[0-9a-fA-F]{3,8}\b/);
  assert.match(scss, /--color-gray-500/);
  assert.match(scss, /2\.75rem/);
  assert.match(scss, /prefers-reduced-motion: reduce/);
});

test('every state has a story and a docs entry', () => {
  ['Default', 'Next', 'Hover', 'Focus', 'Disabled'].forEach((s) => {
    assert.match(stories, new RegExp(`export const ${s} =`));
    assert.match(mdx, new RegExp(`Stories\\.${s}\\}`));
  });
  assert.match(stories, /export const Playground/);
});

test('the disabled rule resets the edge so hover cannot turn it blue', () => {
  const disabled = scss.slice(scss.indexOf('&:disabled'));
  assert.match(disabled, /--icon-button-edge: var\(--color-gray-500\)/);
});
