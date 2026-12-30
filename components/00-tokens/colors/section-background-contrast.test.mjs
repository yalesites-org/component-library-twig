/**
 * Checks for the #1613 section-background contrast audit.
 *
 * Run with the Node test runner (no extra dependency):
 *   node --test components/00-tokens/colors/section-background-contrast.test.mjs
 *
 * Two things are worth guarding here, and neither is the contrast math (that
 * is `contrast-ratio.test.mjs`):
 *
 * 1. `SECTION_THEMES` is hand-transcribed from `_yds-layout.scss`. If someone
 *    re-points a section theme in the SCSS and not here, every number this
 *    audit reports becomes quietly wrong. The first test reads the SCSS and
 *    fails on the drift.
 * 2. The audit's conclusion -- that every section theme's own foreground
 *    clears its own background in all 7 global themes -- is what lets blocks
 *    simply inherit the section's colors instead of naming a slot.
 * 3. The shared rule itself. An earlier version of this file asserted things
 *    about the fix without ever reading it, so deleting the entire rule from
 *    the SCSS left every test green. `readSharedRule()` closes that hole.
 */
import test from 'node:test';
import assert from 'node:assert/strict';

import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

import {
  publishesContract,
  readComponentScss,
  stripComments,
} from './surface-contract.mjs';

import {
  contrastRatio,
  parseColor,
  AA_NORMAL_TEXT,
} from './contrast-ratio.mjs';
import {
  HARDCODED_CANDIDATES,
  SECTION_THEMES,
  sectionBackgrounds,
} from './section-background-contrast.mjs';

// `createRequire` rather than an import attribute, for the reason
// `approved-pairings.mjs` gives: prettier -- which `npm run test` runs --
// cannot parse `with { type: 'json' }` yet.
const require = createRequire(import.meta.url);
const tokens = require('@yalesites-org/tokens/build/json/tokens.json');

const LAYOUT_SCSS = new URL(
  '../../03-organisms/layout/layout/_yds-layout.scss',
  import.meta.url,
);

/**
 * Pull `theme -> { --color-layout-theme, --color-layout-content }` out of the
 * SCSS's `&[data-section-theme='N'] { … }` blocks.
 *
 * Only the two painted properties are read. Everything else in those blocks
 * (links, headings, visited states) is styling this audit does not model, and
 * matching on them would make the test fail for changes it does not care
 * about.
 */
function readLayoutScss() {
  const source = readFileSync(LAYOUT_SCSS, 'utf8');
  const blocks = source.matchAll(
    /&\[data-section-theme='(\w+)'\]\s*\{([\s\S]*?)\n {2}\}/g,
  );
  return Object.fromEntries(
    [...blocks]
      .map(([, theme, body]) => [
        theme,
        body.match(/--color-layout-theme:\s*var\(--color-(slot-[a-z]+)\)/),
        body.match(/--color-layout-content:\s*var\(--color-(slot-[a-z]+)\)/),
      ])
      .filter(([, themeSlot, contentSlot]) => themeSlot && contentSlot)
      .map(([theme, themeSlot, contentSlot]) => [
        theme,
        { background: themeSlot[1], content: contentSlot[1] },
      ]),
  );
}

test('SECTION_THEMES matches the slots _yds-layout.scss actually paints', () => {
  const fromScss = readLayoutScss();

  assert.deepEqual(
    Object.keys(fromScss).sort(),
    Object.keys(SECTION_THEMES).sort(),
    'the SCSS and the audit disagree about which section themes exist',
  );

  Object.entries(fromScss).forEach(([theme, { background, content }]) => {
    assert.equal(
      SECTION_THEMES[theme].background,
      background,
      `section theme ${theme}: background slot drifted from the SCSS`,
    );
    assert.equal(
      SECTION_THEMES[theme].content,
      content,
      `section theme ${theme}: content slot drifted from the SCSS`,
    );
  });
});

test('every section theme foreground clears its own background at AA', () => {
  const failures = sectionBackgrounds()
    .flatMap((bg) =>
      ['content', 'heading', 'link'].map((role) => ({
        bg,
        role,
        ratio: contrastRatio(
          parseColor(bg.backgroundValue),
          parseColor(bg.slots[bg.roles[role]]),
        ),
      })),
    )
    .filter(({ ratio }) => ratio < AA_NORMAL_TEXT)
    .map(
      ({ bg, role, ratio }) =>
        `${bg.globalTheme}/${bg.sectionTheme} ${role}: ${ratio.toFixed(2)}:1`,
    );

  assert.deepEqual(
    failures,
    [],
    'a block that inherits the section foreground would now fail AA here',
  );
});

test('the section-driven line colours clear the non-text minimum everywhere', () => {
  // #1613 re-points `--color-divider` to the section's content colour, which
  // is what drives the divider atom.
  // #1628 re-points Tabs' `--color-border` and `--color-border-selected` at
  // `--color-section-foreground`, which is that same content colour -- so one
  // measurement covers every line this contract draws on a section surface.
  // Non-text, so WCAG 1.4.11's 3:1 rather than 1.4.3's 4.5:1.
  const NON_TEXT_MINIMUM = 3;

  sectionBackgrounds().forEach((bg) => {
    const ratio = contrastRatio(
      parseColor(bg.backgroundValue),
      parseColor(bg.slots[bg.roles.content]),
    );

    assert.ok(
      ratio >= NON_TEXT_MINIMUM,
      `${bg.globalTheme}/${bg.sectionTheme} section line: ${ratio.toFixed(
        2,
      )}:1`,
    );
  });
});

test('the known --color-layout-border failure is still exactly seven/three', () => {
  // `--color-layout-border` was deliberately NOT re-pointed by #1613: the CTA
  // atom paints its filled-button background from it, and it resolves to
  // slot-four, a gold/tan brand accent in four of the seven global themes.
  // Re-pointing it would have turned every filled CTA on a dark section white.
  //
  // So this failure is outstanding, not fixed. (There were two until
  // YaleSites-Internal#1633 moved the tokens to authored hex: seven/four rose
  // from 2.99:1 to 3.06:1.) This test pins the
  // count: it fails if a palette change makes the problem WORSE, and it fails
  // if someone fixes them without updating this comment -- either way the next
  // person finds out rather than inheriting a stale claim.
  //
  // YaleSites-Internal#1641 re-pointed the two consumers that painted this
  // token directly as a line with no paired foreground -- `.yds-layout__divider`
  // (which ALSO carried an undocumented `opacity: 0.5` that independently
  // defeated the first attempt at this fix; see `divider-opacity-composited.test.mjs`)
  // and the divider ATOM (`_yds-divider.scss`) -- to `--color-section-foreground`.
  // Both are confirmed fixed by real render, not just token math: opaque,
  // pixel-sampled `.yds-layout__divider` measured 4.63:1 / 5.72:1 on the two
  // Whitney cells this test names, matching the composited-ratio test exactly.
  // `--color-layout-border` itself is unchanged and still resolves to
  // slot-four here, still failing 3:1 in the abstract, because the
  // CTA/pull-quote-accent chain that reaches it through
  // `--color-section-accent` is deliberately left alone (see the comment in
  // `_yds-pull-quote.scss` for why pull-quote specifically is a design call,
  // not an oversight). The active tab's top border no longer reads it on a
  // themed section; see the tabs row below. This test measures that token,
  // not any fixed consumer, so the count stays one.
  const NON_TEXT_MINIMUM = 3;

  const failing = sectionBackgrounds()
    .filter(
      (bg) =>
        contrastRatio(
          parseColor(bg.backgroundValue),
          parseColor(bg.slots[bg.roles.border]),
        ) < NON_TEXT_MINIMUM,
    )
    .map((bg) => `${bg.globalTheme}/${bg.sectionTheme}`);

  assert.deepEqual(failing, ['seven/three']);
});

/**
 * Read the shared themed-section rule #1613 added.
 *
 * Matched on the literal selector rather than on a theme name, because the
 * whole point of the rule is that it is NOT per theme -- so `readLayoutScss()`
 * above structurally cannot see it.
 */
function readSharedRule() {
  const source = readFileSync(LAYOUT_SCSS, 'utf8');
  const match = source.match(
    /&\[data-section-theme\]:not\(\[data-section-theme='default'\]\)\s*\{([\s\S]*?)\n {2}\}/,
  );

  return match ? match[1] : null;
}

test('the shared themed-section rule exists and drives both properties', () => {
  const body = readSharedRule();

  assert.ok(
    body,
    'the shared .yds-layout[data-section-theme]:not(default) rule is gone',
  );
  assert.match(
    body,
    /--color-divider:\s*var\(--color-layout-content\)/,
    '--color-divider must be driven from the section content colour',
  );
  assert.match(
    body,
    /--color-section-foreground:\s*var\(--color-layout-content\)/,
    '--color-section-foreground must be driven from the section content colour',
  );
  assert.doesNotMatch(
    body,
    /--color-layout-border:/,
    'the CTA atom paints from --color-layout-border, so the shared rule must ' +
      'not re-point it -- see the comment above the rule',
  );
});

test('the surface contract is published in exactly the expected places', () => {
  // The "unthemed rendering is unchanged by construction" argument rests on
  // the contract being unpublished except where intended, so that each
  // consumer's `var(--color-section-foreground, <previous colour>)` fallback
  // applies. Expected: the shared layout rule, plus the self-painting
  // components that reset it for their own descendants.
  //
  // The count went 3 -> 4 in component-library-twig#714, when the single
  // reference card joined `text-with-image` and `content-spotlight-portrait`.
  // That was not bookkeeping: the card paints a fixed Yale-blue fill, and
  // #714 re-points `--color-link-hover` from the section for every link inside
  // a themed section, so without the shadow the card's heading link resolved
  // to the SECTION's foreground -- 1.32:1 on section themes two, five and six.
  // A new self-painting component needs an entry here for the same reason, and
  // this assertion is where that gets noticed.
  //
  // 4 -> 5 in YaleSites-Internal#1628, but the branch history reads 6 -> 5,
  // which is worth spelling out: merging `1616-section-color-parity` in left
  // `_yds-layout.scss` with TWO `[data-component-theme]:not(default)` blocks,
  // each declaring this property, so the real count was briefly 6 and this
  // assertion was failing. Consolidating those blocks removed one, and the
  // callout added one.
  //
  // YaleSites-Internal#1631 changed the SHAPE of this assertion, not just the
  // number. Two things stopped a raw count of `--color-section-foreground:`
  // declarations meaning what it used to:
  //
  //   1. Publishing now normally goes through `tokens.publish-surface(...)`,
  //      so the literal declaration lives once in `_surface-contract.scss` and
  //      the call sites do not spell it out.
  //   2. A component publishes from every block that actually paints -- the
  //      dial loop AND its hand-written theme six block -- so one component
  //      contributes more than one site.
  //
  // Counting FILES rather than declarations survives both, and says the thing
  // the test is really for: this set is the list of surfaces that shadow the
  // section, and nothing should join it silently.
  // Deliberately NOT `surveySurfaces().converted`, which would look like the
  // obvious reuse: that list is filtered to files the guardrail detects as
  // PAINTING, so a file that publishes and later stops painting would silently
  // drop out of it. This assertion has to notice exactly that, so it asks the
  // simpler question -- who publishes -- and answers it over every stylesheet.
  // It is also why the two numbers differ: the guardrail reports 6 converted,
  // this list has 10, the extra four being `_yds-layout.scss` (the origin of the
  // contract, which paints via `--color-layout-*` rather than the block dial)
  // and `_yds-reference-card.scss`, `_yds-event-meta.scss` and
  // `_yds-publication-detail.scss` (which paint at no themed scope at all).
  const publishing = readComponentScss()
    .filter(([, source]) => publishesContract(source))
    .map(([path]) => path)
    .sort();

  assert.deepEqual(publishing, [
    // 10 -> 11 with the listing filter redesign (component-library-twig#649).
    // The Chosen filter field stays white on every section theme, so it
    // publishes that fixed surface for the chips, badge, panel and footer
    // inside, the same flat-surface shape as the meta chips below. That is
    // what lets those read the contract instead of raw palette colors
    // (YaleSites-Internal#1632).
    'components/01-atoms/forms/_yds-form.scss',
    // 11 -> 12 with Site Alert (YaleSites-Internal#2467): each alert type
    // publishes its own background and text colour, so links and text inside
    // keep a readable pair in a dark section.
    'components/02-molecules/alert/_yds-alert.scss',
    'components/02-molecules/banner/action/_yds-action-banner.scss',
    'components/02-molecules/callout/_yds-callout.scss',
    'components/02-molecules/cards/reference-card/_yds-reference-card.scss',
    'components/02-molecules/content-spotlight-portrait/_yds-content-spotlight-portrait.scss',
    // 7 -> 9 with the meta chip conversion (the #1631 "concrete instance of
    // the guardrail" criterion). Like `_yds-reference-card.scss` above, these
    // two paint at NO themed scope -- a fixed `--color-gray-100` chip -- so
    // the guardrail cannot see them and `surveySurfaces()` still reports 6
    // converted while this list holds 10. `META_CHIP_SURFACES` at the foot of
    // this file is what actually pins their wiring and their numbers.
    'components/02-molecules/meta/event-meta/_yds-event-meta.scss',
    'components/02-molecules/meta/publication-meta/_yds-publication-detail.scss',
    // 9 -> 10 when Office Hours (YaleSites-Internal#1707) met this contract on
    // merge: its own-theme dial paints the inner box, so it publishes what it
    // painted for the schedule inside.
    'components/02-molecules/office-hours/_yds-office-hours.scss',
    'components/02-molecules/quote-callout/_yds-quote-callout.scss',
    'components/02-molecules/text-with-image/_yds-text-with-image.scss',
    'components/03-organisms/facts-and-figures-group/_yds-facts-and-figures-group.scss',
    'components/03-organisms/layout/layout/_yds-layout.scss',
  ]);
});

/**
 * Components whose line or heading is drawn on the ENCLOSING surface rather
 * than on one they paint themselves, so a themed section has to supply its
 * colour. Folded in here from yalesites-org/component-library-twig#705, which
 * fixed the slot-nine choice for these three and explicitly deferred the
 * section-supplied half to this issue.
 *
 * Deliberately NOT in this list: `--color-accordion-accent`, the 6px rule on
 * an accordion ITEM. Every non-default dial paints the item its own gray-100
 * fill, so the item owns the surface behind its line and the section never
 * reaches it -- #705 measured that one at 42 failures -> 0 with slot-seven and
 * it needs no section treatment.
 */
const SECTION_SURFACE_CONSUMERS = [
  // Added by YaleSites-Internal#1631. The current-page indicator paints no
  // background of its own, so its fixed brown-grey was unreachable from the
  // section it sits on. The pager renders in views blocks that ARE
  // section-placeable -- post-list, directory, taxonomy_term -- so it is
  // genuinely exposed, which is why it is here and not deferred with the
  // components that only ever render in the banner region.
  {
    name: 'pager current-page indicator',
    file: '../../02-molecules/pager/_yds-pager.scss',
    fallback: '--color-basic-brown-gray',
  },
  // The wrapped-callout border is deliberately not listed. It always follows
  // the block's Theme option, because the callout is decorative
  // (YaleSites-Internal#2314).
  {
    name: 'link-grid column rule',
    file: '../../02-molecules/link-grid/_yds-link-grid.scss',
    fallback: '--color-link-grid-action',
  },
  {
    name: 'accordion group heading',
    file: '../../02-molecules/accordion/_yds-accordion.scss',
    fallback: '--color-basic-white',
  },
  // Added by #1614. `--color-heading` is declared on `.wrapped-callout`
  // itself, and an element's own declaration beats an inherited one whatever
  // the ancestor's specificity -- so a fixed slot-seven here was unreachable
  // from the section, and the heading stayed dark on the dark section
  // backgrounds while the callout's body copy, which inherits, was fine.
  // Matching on file content rather than on a single declaration, so this
  // sitting in the same file as the border consumer above is fine.
  {
    name: 'wrapped-callout heading',
    file: '../../02-molecules/wrapped-callout/_yds-wrapped-callout.scss',
    fallback: '--color-slot-seven',
  },
  // Added by the review of component-library-twig#721. These three are the
  // same defect as the entries above, but they were invisible to the
  // `--color-layout-*` containment test in `color-system-defects.test.mjs`:
  // they never named a layout property at all. They are flat neutrals used as
  // the colour of text drawn on a surface the component does not paint, with
  // no section override anywhere in their file, so nothing was undefined and
  // nothing was dropped -- the only symptom was measured contrast.
  //
  // Measured on section theme one before the fix: the select 1.36:1 and the
  // description 2.62:1. `.taxonomy-list--categories` failed AA on ALL SIX
  // themed sections, worst 1.16:1 on theme four; only `default` passed, and
  // only by 0.11.
  //
  // The greys stay as the CSS fallback, so the de-emphasis they exist to
  // create is unchanged on an unthemed section -- measured identical before
  // and after on `default`. Only the themed sections move, and there the grey
  // was the failure.
  {
    name: '.form-item__select text',
    file: '../../01-atoms/forms/select/_yds-select.scss',
    fallback: '--color-gray-700',
  },
  {
    name: '.form-item__description help text',
    file: '../../01-atoms/forms/textfields/_yds-textfields.scss',
    fallback: '--color-gray-500',
  },
  // `_yds-list.scss` also holds `.taxonomy-list--tags`, which reads the
  // contract with `--color-blue-yale` as ITS fallback. Matching on the grey
  // keeps this row specific to the categories rule.
  {
    name: '.taxonomy-list--categories',
    file: '../../01-atoms/lists/_yds-list.scss',
    fallback: '--color-gray-500',
  },
  // Added by the second review of component-library-twig#721. Tabs is the one
  // file this PR rewrites where the BORDER roles were left flat while the
  // background and action roles were moved onto the contract, so the tab
  // chrome -- the bar's bottom rule, the line under the tab strip, the
  // selected tab's outline, the inactive tabs' top/left edges and the
  // scroll-arrow buttons -- did not follow the section it sits on.
  //
  // Two fallbacks per role, because the two grey pairs live in different
  // rules: `.tabs` itself carries the unthemed default, and the theme-six
  // dial carries the pair it uses for the near-white slot-nine panel it
  // paints for itself. Both keep their previous colour as the CSS fallback,
  // so an unthemed page renders identically -- measured byte-identical before
  // and after.
  //
  // Unlike the form and list rows above, that preserved pair is NOT
  // de-emphasis worth keeping: measured on an unthemed section,
  // `--color-gray-300` is 1.94:1 on white, and on theme six -- whose panel
  // computes to white, because the component-themes map stops at `five` so
  // nothing ever reads its `--color-tabs-background` -- `--color-gray-400` is
  // 2.75:1 and `--color-basic-white` 1.00:1, i.e. invisible. Those are
  // pre-existing 1.4.11 failures that this change deliberately leaves alone:
  // it scopes itself to themed sections, where the grey WAS the regression
  // this PR is fixing. Closing the unthemed ones darkens the resting border on
  // every tab set on the platform, which is a design decision needing its own
  // ticket.
  {
    name: '.tabs --color-border default',
    file: '../../02-molecules/tabs/_yds-tabs.scss',
    fallback: '--color-gray-300',
  },
  {
    name: '.tabs --color-border-selected default',
    file: '../../02-molecules/tabs/_yds-tabs.scss',
    fallback: '--color-gray-500',
  },
  {
    name: '.tabs --color-border theme six',
    file: '../../02-molecules/tabs/_yds-tabs.scss',
    fallback: '--color-gray-400',
  },
  {
    name: '.tabs --color-border-selected theme six',
    file: '../../02-molecules/tabs/_yds-tabs.scss',
    fallback: '--color-basic-white',
  },
  // Added by YaleSites-Internal#1662. Same defect as the select / description
  // / taxonomy rows above, found the same way -- by measurement, because
  // nothing was undefined and nothing was dropped. The meta molecules paint no
  // background of their own, so their date-times, counters, field labels,
  // format overlines and audience lists sit directly on whatever the enclosing
  // section painted, while their colour was a flat neutral chosen against a
  // white page. Measured across 7 global themes x 6 section themes: 128 of 168
  // pairings below 4.5:1, worst 1.00:1.
  //
  // Multiple rows per file, as the four `.tabs` rows above already do. That
  // covers the SPELLING of each fallback; the per-declaration COUNT test
  // further down is what stops one of two declarations sharing a fallback from
  // satisfying the row on its own -- which `event-meta` would otherwise do
  // twice over.
  {
    name: '.basic-meta secondary text',
    file: '../../02-molecules/meta/basic-meta/_yds-basic-meta.scss',
    fallback: '--color-gray-600',
  },
  {
    name: '.event-meta base + past-event icon',
    file: '../../02-molecules/meta/event-meta/_yds-event-meta.scss',
    fallback: '--color-basic-brown-gray',
  },
  {
    name: '.event-meta overline + audience',
    file: '../../02-molecules/meta/event-meta/_yds-event-meta.scss',
    fallback: '--color-gray-500',
  },
  {
    name: '.event-meta__event__label',
    file: '../../02-molecules/meta/event-meta/_yds-event-meta.scss',
    fallback: '--color-gray-800',
  },
  // The localist cell hairline. Every sibling border in that rule draws from
  // `--color-divider`, and this one was left flat. It is NOT converted to
  // `--color-divider` to match them: on a themed section the two resolve to
  // the same value (`--color-layout-content`, _yds-layout.scss lines 315/317),
  // so there is nothing to gain there, and off one `--color-divider` defaults
  // to `--color-gray-500` -- darkening this deliberately lighter hairline on
  // every unthemed page, which is a design change this accessibility fix has
  // no business making.
  {
    name: '.event-meta localist cell hairline',
    file: '../../02-molecules/meta/event-meta/_yds-event-meta.scss',
    fallback: '--color-gray-200',
  },
  {
    name: 'publication-meta text + label mixins',
    file: '../../02-molecules/meta/publication-meta/_yds-publication-meta.scss',
    fallback: '--color-gray-500',
  },
  {
    name: '.publication-detail base',
    file: '../../02-molecules/meta/publication-meta/_yds-publication-detail.scss',
    fallback: '--color-basic-brown-gray',
  },
  {
    name: '.publication-detail__field__label',
    file: '../../02-molecules/meta/publication-meta/_yds-publication-detail.scss',
    fallback: '--color-gray-800',
  },
  // Added by YaleSites-Internal#1641. The active tab's indicator is its TOP
  // border. Inside a themed section it painted `--color-section-accent`
  // (`--color-layout-border`), which measures 2.43:1 and 2.997:1 against the
  // tab on Whitney section themes three and four -- the same two cells the
  // "known --color-layout-border failures" test above counts. The section
  // foreground clears 4.5:1 in every pairing. The bottom `::before` strip is
  // NOT an indicator; see the mask test below.
  {
    name: 'tabs active-tab top border',
    file: '../../02-molecules/tabs/_yds-tabs.scss',
    fallback: '--color-action',
  },
  // Added by YaleSites-Internal#1641. `.yds-layout__divider` paints
  // `--color-layout-border` directly as a line with no paired foreground --
  // unlike the CTA fill/border and pull-quote accent, which reach it
  // through `--color-section-accent` and are not touched by this fix (see the pull-quote comment for why that one specifically is
  // left alone). See the "the known --color-layout-border failure" test
  // above for why the token itself stays baselined, and
  // `divider-opacity-composited.test.mjs` for why this source-presence check
  // alone does not prove the fix actually clears 3:1 -- this element also
  // carried an `opacity` that independently defeated it.
  {
    name: 'layout divider',
    file: '../../03-organisms/layout/layout/_yds-layout.scss',
    fallback: '--color-layout-border',
  },
  // Added by YaleSites-Internal#1641. The divider ATOM (a separate,
  // editor-placed component from the layout's own column separator above)
  // had the same shape of defect: `background: var(--color-section-accent,
  // var(--color-divider))` reached `--color-layout-border` one hop away,
  // still 2.42:1 / 2.99:1 on Whitney section themes three/four. Re-pointed to
  // `--color-section-foreground`, which the component's own docs
  // (`divider.mdx`) already describe as its colour model
  // (`--color-divider`) -- see the comment in `_yds-divider.scss` for why
  // that is the more correct property, not just a safe substitute. No
  // opacity on this element, so the source-presence check here is sufficient
  // -- no composited test needed, unlike the layout divider above.
  {
    name: 'divider atom',
    file: '../../01-atoms/divider/_yds-divider.scss',
    fallback: '--color-divider',
  },
];

SECTION_SURFACE_CONSUMERS.forEach(({ name, file, fallback }) => {
  test(`${name} takes the section foreground, falling back to its own colour`, () => {
    const source = readFileSync(new URL(file, import.meta.url), 'utf8');

    // The fallback is the point: outside a themed section the property is
    // unset, the previous colour applies, and rendering is unchanged by
    // construction. A bare read with no fallback would blank it out.
    assert.match(
      source.replace(/\s+/g, ' '),
      new RegExp(
        `var\\( ?--color-section-foreground, var\\(${fallback}\\) ?\\)`,
      ),
      `${name} must read var(--color-section-foreground, var(${fallback}))`,
    );
  });
});

test('the accordion group heading no longer carves out section theme two', () => {
  // Hard-coded white needed that carve-out because section two is a near-white
  // tint. Now that the heading follows the section's own foreground, the
  // carve-out is not just unnecessary but wrong -- it would leave theme two on
  // the default heading colour while every other theme tracks the section.
  const source = readFileSync(
    new URL(
      '../../02-molecules/accordion/_yds-accordion.scss',
      import.meta.url,
    ),
    'utf8',
  );
  const heading = source.match(/\.accordion__heading \{([\s\S]*?)\n\}/);

  assert.ok(heading, 'the .accordion__heading rule is gone');
  // Either spelling: the carve-out predates the section/block dial split
  // (YaleSites-Internal#1630), so a reintroduced one could be written against
  // either attribute.
  assert.doesNotMatch(
    heading[1],
    /\[data-(component|section)-theme='two'\]/,
    'the section-theme-two carve-out should be gone from the group heading',
  );
});

/**
 * Ties the Tabs source wiring to the measurement above.
 *
 * The consumer rows further up prove each fallback pair is spelled correctly;
 * this proves there is no FOURTH declaration somewhere else in the file still
 * setting a border role to a flat colour. That is the shape the defect
 * actually took: `--color-border` was on the contract nowhere and hardcoded in
 * three separate rules, one of which only applied inside a themed section --
 * exactly where the contract was available and unused.
 */
test('no tab border role is left on a flat colour', () => {
  const source = readFileSync(
    new URL('../../02-molecules/tabs/_yds-tabs.scss', import.meta.url),
    'utf8',
  ).replace(/\s+/g, ' ');

  ['--color-border', '--color-border-selected'].forEach((property) => {
    const declarations = source.match(new RegExp(`${property}: [^;]+;`, 'g'));

    assert.ok(declarations, `${property} is no longer declared at all`);
    declarations.forEach((declaration) => {
      assert.match(
        declaration,
        /var\( ?--color-section-foreground, /,
        `${declaration.trim()} does not read the section contract`,
      );
    });
  });
});

test('the active tab bottom strip stays a mask in the tab background colour', () => {
  // The `::before` strip covers the tab list's bottom rule so the active tab
  // reads as joined to its panel. It is meant to match the tab and measure
  // 1.00:1. Recolouring it adds a bar under the active tab on themed sections
  // only (YaleSites-Internal#1641 review).
  const source = readFileSync(
    new URL('../../02-molecules/tabs/_yds-tabs.scss', import.meta.url),
    'utf8',
  ).replace(/\s+/g, ' ');
  const mask = source.match(/&::before \{([^}]*)\}/);

  assert.ok(mask, 'the active tab ::before mask is gone');
  assert.match(
    mask[1],
    /border-bottom: var\(--size-spacing-3\) solid var\(--color-selected\);/,
    'the mask must paint --color-selected, the active tab background',
  );
});

/**
 * The meta molecules, per DECLARATION (YaleSites-Internal#1662).
 *
 * The `SECTION_SURFACE_CONSUMERS` rows above cover the spelling of each
 * fallback, but they match on file CONTENT -- so one file holding two
 * declarations that share a fallback is satisfied by converting either one.
 * `event-meta` has exactly that shape twice over (two `--color-basic-brown-gray`
 * declarations, two `--color-gray-500`). Counting is what closes the hole, and
 * it is the same shape as the tab-border test above.
 *
 * `profile-meta` is deliberately absent: it paints its own background and
 * re-declares `--color-text` / `--color-heading` per theme, which is the
 * pattern the other four are being brought up to, not a defect.
 * `resource-meta` is absent because it has no flat foreground at all.
 *
 * `flatByDesign` is the count each file may still carry, and why. Two survive,
 * both the same shape -- a rule that paints its own background and therefore
 * pairs its own foreground rather than letting one inherit:
 *
 * - `.event-meta__multiple-dates` (`--color-gray-100` / `--color-gray-800`,
 *   15.03:1). Already paired before #1662.
 * - `.publication-detail__taxonomy-list__item` (`--color-gray-100` /
 *   `--color-basic-brown-gray`, 4.54:1). Newly pinned, and NOT hypothetical:
 *   `yds-publication-detail.twig` prints `{{ item }}` raw and
 *   `ResourceMetaBlock` builds the DCN cell as `#plain_text`, so a non-link
 *   item inherits the component root. Moving that root onto the section
 *   contract therefore put the section's foreground on a chip that stayed
 *   gray-100 -- below AA on 21 of 42 pairings, worst 1.07:1. Pinning the value
 *   it used to inherit keeps rendering identical and closes it.
 *
 * Both are the reason #1631 records for excluding `audio`, and both keep these
 * files' entries in `foreground-purity-baseline.json` honest.
 */
const META_MOLECULES = {
  '_yds-basic-meta.scss': {
    file: '../../02-molecules/meta/basic-meta/_yds-basic-meta.scss',
    flatByDesign: 0,
  },
  '_yds-event-meta.scss': {
    file: '../../02-molecules/meta/event-meta/_yds-event-meta.scss',
    flatByDesign: 1,
  },
  '_yds-publication-meta.scss': {
    file: '../../02-molecules/meta/publication-meta/_yds-publication-meta.scss',
    flatByDesign: 0,
  },
  '_yds-publication-detail.scss': {
    file: '../../02-molecules/meta/publication-meta/_yds-publication-detail.scss',
    flatByDesign: 1,
  },
};

/**
 * A palette token as the DIRECT value of `color:`.
 *
 * Anchored on `color:` immediately followed by the palette `var()`, so the
 * converted form -- `color: var(--color-section-foreground, var(--color-gray-500))`
 * -- does not match even though the same token appears inside it as the
 * fallback. The leading class keeps it off `background-color:` and
 * `-webkit-text-fill-color:`.
 */
const FLAT_FOREGROUND =
  /(?:^|[;{\s])color:\s*var\(--color-(?:gray-\d+|basic-[\w-]+)\)/g;

Object.entries(META_MOLECULES).forEach(([name, { file, flatByDesign }]) => {
  test(`${name} keeps no secondary text on a flat neutral`, () => {
    const source = readFileSync(new URL(file, import.meta.url), 'utf8');
    const found = source.match(FLAT_FOREGROUND) ?? [];

    // Equality, not `<=`. Too FEW means the recorded exception was converted
    // too and this entry is now stale -- the same two-way ratchet
    // `foreground-purity-baseline.json` uses, for the same reason: an
    // allowance nobody has to justify stops being an allowance.
    assert.equal(
      found.length,
      flatByDesign,
      `${name}: ${
        found.length
      } flat foreground(s), expected ${flatByDesign} -- ${found
        .map((declaration) => declaration.trim())
        .join(' | ')}`,
    );
  });
});

/**
 * The measurement the conversion rests on, both directions.
 *
 * The grays fail and the section's own foreground passes -- on every one of the
 * 42 (global theme x section theme) pairings. Asserting the "before" half too
 * is what keeps this from going stale: if a palette change ever made the grays
 * legible everywhere, this test says so instead of leaving a conversion nobody
 * can justify.
 */
test('meta secondary text: the grays fail and the section foreground passes', () => {
  const grays = {
    '--color-gray-500': tokens.color.gray['500'],
    '--color-gray-600': tokens.color.gray['600'],
    '--color-gray-800': tokens.color.gray['800'],
    '--color-basic-brown-gray': tokens.color.basic['brown-gray'],
  };
  const backgrounds = sectionBackgrounds();

  Object.entries(grays).forEach(([name, value]) => {
    const gray = parseColor(value);
    const failing = backgrounds.filter(
      (background) =>
        contrastRatio(parseColor(background.backgroundValue), gray) <
        AA_NORMAL_TEXT,
    );

    assert.ok(
      failing.length > 0,
      `${name} now clears AA on all ${backgrounds.length} section backgrounds -- ` +
        'the reason meta text was moved off it no longer holds; re-check #1662',
    );
  });

  const contractFailures = backgrounds.filter(
    (background) =>
      contrastRatio(
        parseColor(background.backgroundValue),
        parseColor(background.slots[background.roles.content]),
      ) < AA_NORMAL_TEXT,
  );

  assert.equal(
    contractFailures.length,
    0,
    `the section foreground meta text now follows must clear AA everywhere: ${contractFailures
      .map(
        (background) => `${background.globalTheme}/${background.sectionTheme}`,
      )
      .join(', ')}`,
  );
});

/**
 * The guardrail the chip above went through: paint a background, pair a
 * foreground (YaleSites-Internal#1662).
 *
 * `.publication-detail__taxonomy-list__item` painted `--color-gray-100` and set
 * no `color`, so it silently rode on whatever its ancestor happened to be. That
 * is invisible until the ancestor moves -- which is exactly what converting
 * these components to the section contract does, and it turned a passing 4.54:1
 * into 1.07:1 on half the pairings before review caught it.
 *
 * So assert the rule directly rather than trusting each conversion to remember
 * it: in these files, a rule that sets `background-color` to a flat palette
 * token must set `color` in the same rule. This is the per-file, enforceable
 * form of the guardrail #1631's acceptance criteria describe for the whole
 * library.
 */
/**
 * Rules that paint a background and pair no foreground, on purpose, for now.
 *
 * All zero, as of #1631's chip conversion. This entry was `_yds-event-meta.scss: 2`
 * when #1662 added the check, and the comment it carried is worth keeping as the
 * record of why:
 *
 * > `.event-meta__event-types__type` and `.event-meta__event-topics__topic` are
 * > the same shape as the publication-detail chip, and they are NOT pinned here.
 * > They have no live defect [...] and pinning them would add two raw palette
 * > foregrounds, pushing this file's `foreground-purity-baseline.json` count UP
 * > for a purely speculative hardening. [...] "safe because the template always
 * > emits an anchor" is exactly the assumption that failed on the
 * > publication-detail chip, and those anchors colour themselves from
 * > `var(--color-text)`, which is its own AA failure on a themed section
 * > (1.07:1). Both belong to #1631's guardrail work, which should fix the chip
 * > and its link together rather than have this PR half-do it.
 *
 * #1631 has now done exactly that: both chips publish the surface they paint and
 * pair its foreground, and their anchors read it instead of `--color-text`. The
 * palette-foreground objection did not apply in the end -- `chip-surface` pairs
 * `var(--color-section-foreground)`, a semantic read, so
 * `foreground-purity-baseline.json` is unchanged and that baseline still only
 * falls.
 *
 * The count stays asserted, so a new unpaired background cannot appear
 * unnoticed in any of these files.
 */
const BACKGROUND_WITHOUT_FOREGROUND = {
  '_yds-basic-meta.scss': 0,
  '_yds-event-meta.scss': 0,
  '_yds-publication-meta.scss': 0,
  '_yds-publication-detail.scss': 0,
};

Object.entries(META_MOLECULES).forEach(([name, { file }]) => {
  test(`${name} pairs a foreground with every background it paints`, () => {
    const source = readFileSync(new URL(file, import.meta.url), 'utf8');
    const unpaired = [];

    // Walk each `background-color: var(--color-<palette>)` forward to the end
    // of its own rule, tracking brace depth so a nested rule's `color` (the
    // chip's `a { color: ... }`, which only applies to links) does not count.
    const painted = source.matchAll(
      /(?:^|[;{\s])background-color:\s*var\(--color-(?:gray-\d+|basic-[\w-]+)\)/g,
    );

    [...painted].forEach((match) => {
      let depth = 0;
      let index = match.index + match[0].length;
      let paired = false;

      while (index < source.length) {
        const character = source[index];
        if (character === '{') depth += 1;
        else if (character === '}') {
          if (depth === 0) break;
          depth -= 1;
        } else if (
          depth === 0 &&
          /[;{\s]/.test(source[index - 1]) &&
          source.startsWith('color:', index)
        ) {
          paired = true;
        }
        index += 1;
      }

      if (!paired) unpaired.push(match[0].trim());
    });

    assert.equal(
      unpaired.length,
      BACKGROUND_WITHOUT_FOREGROUND[name],
      `${name}: ${
        unpaired.length
      } background(s) painted without pairing a foreground in the same rule, expected ${
        BACKGROUND_WITHOUT_FOREGROUND[name]
      } -- such text follows an ancestor the rule does not control: ${unpaired.join(
        ' | ',
      )}`,
    );
  });
});

/**
 * The meta chip/tag lists (YaleSites-Internal#1631, the "concrete instance of
 * the guardrail" acceptance criterion; surfaced during review of
 * component-library-twig#729).
 *
 * These three chips are the one shape `surface-contract.mjs` cannot see: they
 * paint a FIXED `--color-gray-100` at no themed scope at all, so the guardrail
 * would have to flag every piece of flat chrome in the library to catch them.
 * They are converted by hand, and this is the table that holds them instead.
 *
 * The defect, measured on the background they paint:
 *
 * - Resting: the anchors read `var(--color-text)`, which is the ENCLOSING
 *   surface's foreground, not the chip's. On block dials one to four, and on
 *   the `gray-700` / `gray-800` / `blue-yale` basic themes, that resolves to
 *   white -- **1.07:1**, the washed-out chips in the Old Blues visreg story.
 *   Only block dial five (11.26:1) and the light basic themes were ever legible.
 * - Visited: a dark themed section re-points `--color-link-visited-base` to
 *   `--color-link-visited-light` (`_yds-layout.scss:112-147`), which the chip
 *   inherits -- **1.32:1**. `a:visited` outranks a plain `color:` on the same
 *   anchor, so fixing only the resting state leaves this one invisible.
 *
 * Both states end on the chip's own published foreground. Visited collapsing
 * into the resting colour is deliberate and not new: `_yds-layout.scss:63-66`
 * already does exactly this for link-grid ("match section copy -- no default
 * purple :visited from link mixin"). Pointing it at the dark purple swatch
 * instead would read a raw palette token in foreground position, which is the
 * thing `foreground-purity.mjs` exists to stop.
 *
 * Hover is deliberately NOT in this table: `plain-link` self-declares
 * `--color-link-hover: var(--color-slot-two)` on the anchor itself, and a
 * declaration on the element beats the section's inherited one, so hover
 * already resolves to the global accent (4.98:1 to 6.84:1, all clearing AA).
 * That self-declaration is the very thing #1631 wants removed elsewhere; if a
 * later phase removes it from `plain-link`, hover joins this table.
 *
 * `--color-gray-700` is the published foreground because it is not a new
 * colour: it is exactly what these anchors already resolve to wherever they are
 * currently legible (it is the `text` value of every light basic theme). So the
 * light themes render byte-identically and only the failing combinations move.
 *
 * `surface` (the rule that paints) and `anchor` (the rule that colours the
 * link) are carried per row rather than derived from `name`, because the two
 * files are shaped differently: event-meta writes the chip rules flat at the
 * top level and delegates both to `chip-surface` / `chip-link` mixins, while
 * publication-detail nests everything under `.publication-detail` with an `&__`
 * prefix and declares both inline. Both are asserted PER CHIP rather than per
 * file, because a file-level match is satisfied by either chip and would let
 * the other silently revert to painting a bare background.
 */
const META_CHIP_SURFACES = [
  {
    name: '.event-meta__event-types__type',
    file: '../../02-molecules/meta/event-meta/_yds-event-meta.scss',
    surface: '.event-meta__event-types__type',
    anchor: '.event-meta__event-types__type a',
  },
  {
    name: '.event-meta__event-topics__topic',
    file: '../../02-molecules/meta/event-meta/_yds-event-meta.scss',
    surface: '.event-meta__event-topics__topic',
    anchor: '.event-meta__event-topics__topic a',
  },
  {
    name: '.publication-detail__taxonomy-list__item',
    file: '../../02-molecules/meta/publication-meta/_yds-publication-detail.scss',
    surface: '&__taxonomy-list__item',
    anchor: '&__taxonomy-list__item',
  },
];

/**
 * The chip stylesheets, comment-stripped and whitespace-normalised once each.
 *
 * Keyed by unique file, not per row: two of the three chips live in
 * `_yds-event-meta.scss`, and the assertions below would otherwise read and
 * normalise it once per row and once per test.
 *
 * `stripComments` is not cosmetic. The brace-counting below stops at the first
 * `}`, and a comment can contain one: merging #1662 brought a comment into the
 * publication-detail chip rule quoting the Twig `{{ item }}`, which truncated
 * the captured rule body mid-comment and failed both chip assertions. Reusing
 * the same helper `foreground-purity.mjs` and `surface-contract.mjs` already
 * strip with, so all three gates agree on what counts as source.
 */
const CHIP_SOURCES = new Map(
  [...new Set(META_CHIP_SURFACES.map(({ file }) => file))].map((file) => [
    file,
    stripComments(readFileSync(new URL(file, import.meta.url), 'utf8')).replace(
      /\s+/g,
      ' ',
    ),
  ]),
);

/**
 * The body that actually carries a rule's declarations, following one `@include`.
 *
 * One level of indirection has to be followed or these assertions go vacuous:
 * `_yds-event-meta.scss` shares both chip rules through `chip-surface` /
 * `chip-link` mixins, so each rule holds nothing but `@include <mixin>;`, and
 * matching on the rule alone would happily pass while the mixin set
 * `--color-text`. Verified by mutation -- reverting a mixin's declaration is
 * caught only because of this hop.
 *
 * Matches `@include <name>;` only, so a `@include tokens.publish-surface(...)`
 * (dotted, with arguments) is read as a declaration in this body rather than
 * mistaken for a delegation to follow.
 *
 * `[^}]*` stops at the first `}`, which is why publication-detail can use the
 * same string for `surface` and `anchor`: its captured body happens to run
 * through the nested `a { ... }` rule. That is incidental, not designed -- if
 * that nested rule is ever moved ABOVE the chip's own declarations, the
 * `surface` row stops seeing them and would need its own selector.
 */
function declaringBody(source, selector) {
  const rule = source.match(
    new RegExp(`${selector.replace(/[.$]/g, '\\$&')} \\{([^}]*)`),
  );
  if (!rule) return null;

  const delegated = rule[1].match(/@include ([\w-]+);/);
  if (!delegated) return rule[1];

  const mixin = source.match(new RegExp(`@mixin ${delegated[1]} \\{([^}]*)`));

  return mixin ? mixin[1] : rule[1];
}

test('every meta chip publishes the fixed surface it paints', () => {
  META_CHIP_SURFACES.forEach(({ name, file, surface }) => {
    const body = declaringBody(CHIP_SOURCES.get(file), surface);

    assert.ok(body, `the ${name} rule is gone`);
    // Whitespace-normalised, but prettier wraps the argument list only when it
    // does not fit, so the optional inner spaces are load-bearing: event-meta
    // fits on one line and publication-detail does not.
    assert.match(
      body,
      /@include tokens\.publish-surface\( ?var\(--color-gray-100\), var\(--color-gray-700\) ?\);/,
      `${name} must publish the fixed gray-100 surface it paints`,
    );

    // A dark themed section re-points the visited pair to the near-white
    // `light` tokens for copy drawn on the SECTION. The chip paints its own
    // near-white background, so it has to re-point them at the foreground it
    // publishes -- and it must do so on the CHIP, because `a:visited` outranks
    // a plain `color:` on the anchor.
    ['--color-link-visited-base', '--color-link-visited-hover'].forEach(
      (property) => {
        assert.match(
          body,
          new RegExp(`${property}: var\\(--color-section-foreground\\);`),
          `${name} must point ${property} at the surface it publishes`,
        );
      },
    );
  });
});

test('no meta chip anchor still reads the enclosing surface foreground', () => {
  // The regression this closes: `color: var(--color-text)` on the anchor is a
  // read of the surface the chip SITS ON, against the background the chip
  // PAINTS. Scoped to the chip anchors -- `.event-meta__address` and
  // `.event-meta__format` read `--color-text` legitimately, because they paint
  // no background and so genuinely belong to the enclosing surface.
  META_CHIP_SURFACES.forEach(({ name, file, anchor }) => {
    const body = declaringBody(CHIP_SOURCES.get(file), anchor);

    assert.ok(body, `the ${name} anchor rule is gone`);
    // Asserted positively as well, so deleting the declaration outright cannot
    // pass this test by leaving nothing to match.
    assert.match(
      body,
      /color: var\(--color-section-foreground\)/,
      `${name} must colour its anchor from the surface it paints`,
    );
    assert.doesNotMatch(
      body,
      /color: var\(--color-text\)/,
      `${name} must not read --color-text, the enclosing surface's foreground`,
    );
  });
});

test('the published chip pairing clears AA, and the pairing it replaced does not', () => {
  // Values come from `HARDCODED_CANDIDATES`, which reads the tokens package, so
  // a revision to gray-100 or gray-700 upstream is measured here rather than
  // silently testing a colour the chip no longer paints.
  const chip = parseColor(HARDCODED_CANDIDATES['gray-100']);
  const published = contrastRatio(
    parseColor(HARDCODED_CANDIDATES['gray-700']),
    chip,
  );

  assert.ok(
    published >= AA_NORMAL_TEXT,
    `the published chip foreground is ${published.toFixed(2)}:1, below AA`,
  );

  // Guards the premise rather than the fix: white is what `--color-text`
  // resolves to on every dark theme, and inheriting it was the defect. If this
  // ever clears AA on its own, the conversion has stopped being load-bearing
  // and this whole table should be revisited rather than quietly kept.
  const inherited = contrastRatio(
    parseColor(HARDCODED_CANDIDATES['basic-white']),
    chip,
  );

  assert.ok(
    inherited < AA_NORMAL_TEXT,
    `inheriting a dark theme's --color-text now measures ${inherited.toFixed(
      2,
    )}:1 -- the defect this table documents no longer exists as described`,
  );
});
