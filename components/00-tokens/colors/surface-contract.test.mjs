/**
 * The surface-contract guardrail (YaleSites-Internal#1631, Phase 2).
 *
 * `surface-contract.mjs` holds the reasoning and the detection; this file turns
 * it into a build failure. The invariant it defends, in one line:
 *
 *   If a component paints a background, it must publish the contract.
 *
 * Without it, Phase 2 converts a component and nothing stops the next one from
 * arriving unconverted -- and an unconverted painting surface is not a cosmetic
 * gap, it is the original bug, reintroduced. The AC asks for this to land *with*
 * the conversion rather than after it, for exactly that reason.
 *
 * The tests below come in two halves, the same split the other gates in this
 * directory use. The first half asserts against the real stylesheets, so it can
 * only prove the invariant holds today. The second half runs the classifier on
 * synthetic input, so the gate is also known to go red -- a gate nobody has
 * seen fail is a gate nobody knows works.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import * as sass from 'sass';

import {
  BASELINED,
  OUT_OF_SCOPE,
  PENDING,
  paintsThemedBackground,
  publishesContract,
  stripComments,
  surveySurfaces,
  themedProperties,
  unpublishedPaintingScopes,
} from './surface-contract.mjs';

// --- Against the real stylesheets ----------------------------------------

test('no component paints a themed background without publishing the contract', () => {
  const { newLeaks } = surveySurfaces();

  assert.deepEqual(
    newLeaks,
    [],
    'these stylesheets paint a background at a themed scope but never declare ' +
      '--color-section-background / --color-section-foreground, so everything ' +
      "inside them reads the ENCLOSING surface's foreground against the " +
      'background they just painted. Publish the contract next to the paint -- ' +
      'components/02-molecules/callout/_yds-callout.scss is the reference ' +
      'implementation. Adding the file to surface-contract-baseline.json is ' +
      `not a fix.\n${newLeaks.join('\n')}`,
  );
});

test('a converted surface is removed from the pending list rather than left in it', () => {
  const { fixedPending } = surveySurfaces();

  assert.deepEqual(
    fixedPending,
    [],
    'these stylesheets now publish the contract but are still listed in ' +
      'surface-contract-baseline.json (in either section). Delete their ' +
      'entries, or the guardrail ' +
      `silently stops enforcing a surface that is already fixed.\n${fixedPending.join(
        '\n',
      )}`,
  );
});

test('a pending entry that no longer paints a themed background is stale', () => {
  const { stalePending } = surveySurfaces();

  assert.deepEqual(
    stalePending,
    [],
    'these paths are listed in surface-contract-baseline.json (in either ' +
      'section) but no longer ' +
      'paint a themed background -- either the file moved or the paint went ' +
      'away. A stale entry suppresses nothing while looking like it suppresses ' +
      `something.\n${stalePending.join('\n')}`,
  );
});

test('every pending entry states a reason and the ticket that owns it', () => {
  // Held to the same standard as `contrast-gate.test.mjs:84-96`, deliberately:
  // a pending entry without a real reason and a real ticket is
  // indistinguishable from an opt-out, and two baselines in one directory
  // enforcing different standards for the same thing is how one of them ends
  // up meaning nothing.
  Object.entries(PENDING).forEach(([path, entry]) => {
    assert.ok(
      entry.reason && entry.reason.length > 20,
      `pending entry ${path} needs a reason explaining why it is not converted yet`,
    );
    assert.match(
      entry.ticket,
      /^yalesites-org\/[\w-]+#\d+$/,
      `pending entry ${path} needs a fully-qualified owning ticket, so the ` +
        'burn-down is traceable to work someone is actually doing',
    );
  });
});

test('every out-of-scope entry states a reason and what would end it', () => {
  // Held to a standard, but a different one from `pending`. These will never burn down, so a
  // ticket would be a fiction -- what they need instead is the condition that would move them
  // back into `pending`. Without it "out of scope" is just an opt-out with better manners, and
  // a surface that quietly became section-placeable would sit here unnoticed.
  Object.entries(OUT_OF_SCOPE).forEach(([path, entry]) => {
    assert.ok(
      entry.reason && entry.reason.length > 20,
      `out-of-scope entry ${path} needs a reason explaining why the leak is unreachable there`,
    );
    assert.ok(
      entry.revisit && entry.revisit.length > 20,
      `out-of-scope entry ${path} needs a "revisit" condition saying what would put it back ` +
        'into pending -- otherwise nothing distinguishes it from an opt-out',
    );
    assert.ok(
      !('ticket' in entry),
      `out-of-scope entry ${path} carries a ticket, which means it is contrast debt after ` +
        'all -- move it to pending, where the burn-down can count it',
    );
  });
});

test('the two baseline sections do not overlap', () => {
  // The gate reads the union, so a path in both would be suppressed correctly and look fine --
  // while being counted once as debt and once as not-debt, which is precisely the confusion
  // the split was made to remove.
  const both = Object.keys(PENDING).filter((path) => path in OUT_OF_SCOPE);

  assert.deepEqual(
    both,
    [],
    'these paths appear in BOTH pending and out_of_scope in ' +
      `surface-contract-baseline.json -- pick one:\n${both.join('\n')}`,
  );
  assert.equal(
    Object.keys(BASELINED).length,
    Object.keys(PENDING).length + Object.keys(OUT_OF_SCOPE).length,
  );
});

test('the burn-down is actually burning down', () => {
  const { converted } = surveySurfaces();

  // Pinned to the exact list rather than `length > 0`. The loose form claims to
  // be the vacuity guard for the three assertions above but barely is: one
  // surviving detection would satisfy it. (`stalePending` would also catch a
  // wholly broken detector, since all fifteen baselined paths would fall out --
  // but that is a guard in a different test, and this one should stand up on
  // its own.)
  assert.deepEqual(converted, [
    'components/02-molecules/banner/action/_yds-action-banner.scss',
    'components/02-molecules/callout/_yds-callout.scss',
    'components/02-molecules/content-spotlight-portrait/_yds-content-spotlight-portrait.scss',
    'components/02-molecules/office-hours/_yds-office-hours.scss',
    'components/02-molecules/quote-callout/_yds-quote-callout.scss',
    'components/02-molecules/text-with-image/_yds-text-with-image.scss',
    'components/03-organisms/facts-and-figures-group/_yds-facts-and-figures-group.scss',
  ]);
});

// --- The classifier itself, on synthetic input ---------------------------

test('a background painted inside a dial block counts, whatever the value', () => {
  // A flat grey painted at a themed scope leaks worse than a slot colour: it
  // does not move with the theme at all. This is the meta chip shape (#1662).
  const source = `
    .thing {
      &[data-component-theme='one'] {
        background-color: var(--color-gray-100);
      }
    }
  `;

  assert.equal(paintsThemedBackground(source), true);
});

test('a private variable named in the dial and painted at the root counts', () => {
  const source = `
    .thing {
      --color-thing-fallback: var(--color-gray-100);

      @each $theme, $value in $themes {
        &[data-component-theme='#{$theme}'] {
          --color-thing-background: var(--component-themes-#{$theme}-background);
        }
      }

      background-color: var(--color-thing-background);
    }
  `;

  assert.equal(paintsThemedBackground(source), true);

  // Only declarations INSIDE the dial block are collected -- a root-level one
  // is not part of the block dial and must not make the file look themed.
  const themed = themedProperties(source);
  assert.equal(themed.has('--color-thing-background'), true);
  assert.equal(themed.has('--color-thing-fallback'), false);
});

test('a background that sets no colour is not painting a surface', () => {
  const source = `
    .thing {
      &[data-component-theme='one'] {
        background-color: transparent;
      }
    }
  `;

  assert.equal(paintsThemedBackground(source), false);
});

test('a component with no themed scope at all is out of scope', () => {
  const source = `
    .thing {
      background-color: var(--color-gray-100);
    }
  `;

  assert.equal(paintsThemedBackground(source), false);
});

test('publishing needs both halves of the contract, not just a foreground', () => {
  // text-with-image and content-spotlight-portrait each declared only
  // `--color-section-foreground` before #1631. A foreground with no matching
  // background is half a contract: a descendant reading
  // `var(--color-section-background)` still resolves to the section's.
  const foregroundOnly = `--color-section-foreground: var(--color-text);`;
  const both = `
    --color-section-background: var(--color-background);
    --color-section-foreground: var(--color-text);
  `;

  assert.equal(publishesContract(foregroundOnly), false);
  assert.equal(publishesContract(both), true);
});

test('prose describing the contract is not mistaken for declaring it', () => {
  // _yds-layout.scss explains the whole contract in ~90 lines of comment, and
  // several components quote the property names in theirs.
  const source = `
    // Sets --color-section-background: var(--color-thing) for its descendants.
    /* --color-section-foreground: var(--color-text); */
    .thing {
      &[data-component-theme='one'] {
        background-color: var(--color-gray-100);
      }
    }
  `;

  assert.equal(publishesContract(stripComments(source)), false);
});

test('a painting block is caught even when another block in the file publishes', () => {
  // The file-level check alone says "this file publishes" and moves on. But
  // theme six has a hand-written block in every converted component (it paints
  // slot-nine, not the dial loop's colours), so each of those needs a SECOND
  // publish -- and forgetting that one is the most likely way to get this
  // wrong. Verified against the real tree:
  // deleting only the theme-six publish from
  // `_yds-facts-and-figures-group.scss` turns the gate red.
  const source = `
    .thing {
      &[data-component-theme='one'] {
        background-color: var(--color-thing-background);

        @include tokens.publish-surface(
          var(--color-thing-background),
          var(--color-text)
        );
      }

      &[data-component-theme='six'] {
        background-color: var(--color-thing-background);
      }
    }
  `;

  assert.equal(publishesContract(source), true, 'the file does publish');
  assert.equal(
    unpublishedPaintingScopes(source).length,
    1,
    'but one themed block paints without publishing inside itself',
  );
  assert.deepEqual(
    surveySurfaces([['components/thing.scss', source]]).newLeaks,
    ['components/thing.scss'],
  );
});

// --- The mixin's link colours (YaleSites-Internal#2465) ---------------------

const compilePublishSurface = (args) =>
  sass.compileString(
    `@use 'components/00-tokens/colors/surface-contract' as tokens;
     .block { @include tokens.publish-surface(${args}); }`,
    {
      loadPaths: [process.cwd()],
      logger: sass.Logger.silent,
    },
  ).css;

test('publish-surface sets both link colours, defaulting to the accent', () => {
  const css = compilePublishSurface('#fff, #000, #123456');

  assert.match(css, /--color-link-base:\s*#123456;/);
  assert.match(css, /--color-link-hover:\s*#123456;/);
});

test('publish-surface link colours follow the foreground when no accent is passed', () => {
  const css = compilePublishSurface('#fff, #000');

  assert.match(css, /--color-link-base:\s*#000;/);
  assert.match(css, /--color-link-hover:\s*#000;/);
});

test('publish-surface takes an explicit link colour over the accent', () => {
  const css = compilePublishSurface('#fff, #000, #123456, #abcdef');

  assert.match(css, /--color-link-base:\s*#abcdef;/);
  assert.match(css, /--color-link-hover:\s*#abcdef;/);
  assert.match(css, /--color-section-accent:\s*#123456;/);
});
