/**
 * No link rule sets its own colour custom property (YaleSites-Internal#2464).
 *
 * A custom property declared on an element beats one inherited from an
 * ancestor, whatever the ancestor's specificity. A link that declares
 * `--color-link-*` itself therefore ignores the value each section or block
 * sets for the surface it paints. Defaults live at the global theme root; the
 * link styles only read them.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';

import { parse } from 'postcss';
import * as sass from 'sass';

const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(here, '../../../..');

const FILES = [
  'components/01-atoms/controls/text-link/_yds-text-link.scss',
  'components/01-atoms/controls/text-copy-button/_yds-text-copy-button.scss',
];

/** Compiled link rules: selectors that style a link element or class. */
function compile(file) {
  const abs = path.join(repoRoot, file);
  const source = readFileSync(abs, 'utf8');
  const mixinCalls =
    /@mixin\s+(link|plain-link|clickable-component-heading-link)\b/;
  assert.ok(source.length > 0);
  // Compile the file's mixins by including them under a probe selector.
  const probe = `${source}\n${
    mixinCalls.test(source)
      ? '.probe-link { @include link; }\n.probe-plain { @include plain-link; }\n.probe-heading { @include clickable-component-heading-link; }'
      : ''
  }`;
  return sass.compileString(probe, {
    loadPaths: [repoRoot, path.join(repoRoot, 'node_modules')],
    url: new URL(`file://${abs}`),
    quietDeps: true,
    logger: sass.Logger.silent,
  }).css;
}

FILES.forEach((file) => {
  test(`${file} sets no --color-link-* on a link rule`, () => {
    const offenders = [];
    parse(compile(file)).walkDecls(/^--color-link-/, (decl) => {
      const selector = decl.parent.selector || '';
      // A theme surface (a rule whose subject is a data-*-theme element) may
      // set the colour for the links inside it; the link itself may not.
      const isLinkRule = selector.split(',').some((s) => {
        const subject = s
          .trim()
          .split(/\s+|\s*[>+~]\s*/)
          .pop();
        return !/\[data-(basic|global)-theme/.test(subject);
      });
      if (isLinkRule) offenders.push(`${selector} { ${decl.prop} }`);
    });
    assert.deepEqual(offenders, []);
  });
});
