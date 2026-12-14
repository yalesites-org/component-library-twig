/**
 * The default taxonomy box hovers in the global theme accent, in every global
 * theme (YaleSites-Internal#2464). Links no longer set their own hover colour,
 * so the gray the box pins for its links would otherwise reach them.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { parse } from 'postcss';
import * as sass from 'sass';

const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(here, '../../..');
const file = path.join(here, '_yds-taxonomy-display.scss');

const { css } = sass.compile(file, {
  loadPaths: [repoRoot, path.join(repoRoot, 'node_modules')],
  quietDeps: true,
  logger: sass.Logger.silent,
});

const THEMES = ['one', 'two', 'three', 'four', 'five', 'six', 'seven'];

THEMES.forEach((theme) => {
  test(`default taxonomy box hovers in the theme ${theme} accent`, () => {
    const hovers = [];
    parse(css).walkRules((rule) => {
      const sel = rule.selector.replace(/['"]/g, '');
      if (
        sel.includes(`[data-global-theme=${theme}]`) &&
        sel.includes('[data-component-theme=default]')
      ) {
        rule.walkDecls('--color-link-hover', (d) => hovers.push(d.value));
      }
    });
    assert.deepEqual(
      hovers.map((v) => v.replace(/\s+/g, '')),
      [`var(--global-themes-${theme}-colors-slot-two)`],
    );
  });
});
