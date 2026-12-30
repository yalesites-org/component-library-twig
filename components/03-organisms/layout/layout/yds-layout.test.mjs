/**
 * Structural guarantees for the section layout organism (YaleSites-Internal#1613).
 *
 * These read `_yds-layout.scss` and `yds-layout.twig` rather than rendering
 * them. That is deliberate: the three things guarded here are all "the source
 * says what we think it says" invariants, and every one of them has already
 * been broken once by a change that looked local.
 *
 *  1. A themed section paints through `paint-surface`, which sets the link
 *     halo with the paint (YaleSites-Internal#2460). Themes one-five get it
 *     from the `@each $theme` loop because they are keys in the
 *     `component-themes` token map. Theme six became a key in
 *     YaleSites-Internal#1680, but its block stays hand-written so it holds
 *     against an older tokens release.
 *  2. One signature for every layout. `yds-layout.twig` is the single place
 *     that emits `class="yds-layout layout"` plus the `data-component-*`
 *     attributes, so a new section type is a new `component__layout` value and
 *     nothing else.
 *  3. The 70/30 separator is drawn once, and only when the editor asked for it.
 *     A 70/30 draws its separator as a `border-left` on
 *     `.yds-layout__secondary` while 50/50 and 33/33/33 render the
 *     `.yds-layout__divider` element, so for one section the two must never
 *     both draw -- and the border must be gated on the same Divider toggle the
 *     element is, or the control is a no-op on 70/30.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { expandPaintSurface } from '../../../00-tokens/colors/paint-surface.mjs';

const LAYOUT_SCSS = new URL('./_yds-layout.scss', import.meta.url);
const LAYOUT_TWIG = new URL('./yds-layout.twig', import.meta.url);

const scss = () => readFileSync(LAYOUT_SCSS, 'utf8');
const twig = () => readFileSync(LAYOUT_TWIG, 'utf8');

/**
 * Body of the `&[data-section-theme='<theme>'] { … }` block.
 *
 * Terminates on a closing brace at the block's own indentation, so nested
 * rules inside the block are included rather than cutting the match short.
 */
function themeBlock(theme) {
  const match = scss().match(
    new RegExp(
      `&\\[data-section-theme='${theme}'\\]\\s*\\{([\\s\\S]*?)\\n {2}\\}`,
    ),
  );
  return match ? match[1] : null;
}

/** Body of the `@each $theme, $value in $layout-component-themes` loop. */
function eachThemeLoop() {
  const match = scss().match(
    /@each \$theme, \$value in \$layout-component-themes \{([\s\S]*?)\n {2}\}/,
  );
  return match ? match[1] : null;
}

/**
 * Does this rule body paint the section colour through `paint-surface`, and
 * leave the halo to it rather than setting `--color-text-shadow` by hand?
 */
function paintsThroughSurface(body) {
  return (
    /@include tokens\.paint-surface\(var\(--color-layout-theme\)\)/.test(
      body,
    ) && !/--color-text-shadow\s*:/.test(body)
  );
}

test('themes one-five paint through paint-surface in the @each loop', () => {
  const loop = eachThemeLoop();

  assert.ok(loop, 'the @each $layout-component-themes loop is gone');
  assert.ok(
    paintsThroughSurface(loop),
    'the @each loop must paint the section with paint-surface, which sets ' +
      'the link halo with it, and set no --color-text-shadow of its own',
  );
});

test('section theme six paints through paint-surface too', () => {
  // The @each loop covers six only when the installed tokens include the key
  // (YaleSites-Internal#1680), so the hand-written copy is what guarantees it.
  const body = themeBlock('six');

  assert.ok(body, "the &[data-section-theme='six'] block is gone");
  assert.ok(
    paintsThroughSurface(body),
    'section theme six must paint with paint-surface, like themes one-five',
  );
});

test('link hover reaches a link by inheritance, not a per-link rule', () => {
  // A themed section used to re-declare `--color-link-hover` on a list of link
  // selectors, including `.wrapped-callout__content a`, because the link atom
  // declared hover on the link itself. The atom no longer does
  // (YaleSites-Internal#2464), so the section root's value is inherited and a
  // block inside the section can set its own. Comments stripped so prose
  // cannot satisfy or fail the check.
  const source = scss().replace(/\/\/.*$/gm, '');
  const onLinks = [...source.matchAll(/([^{};]*)\{\s*--color-link-hover:/g)]
    .map((m) => m[1].trim())
    .filter((sel) => sel && !/^&\[data-/.test(sel) && !sel.startsWith('['));

  assert.deepEqual(
    onLinks,
    [],
    'the layout must declare --color-link-hover only on section roots, not on ' +
      'link selectors, or it overrides the hover colour a block sets',
  );
  assert.match(
    source,
    /--color-link-hover:\s*var\(--color-slot-(seven|eight)\)/,
    'the per-theme section blocks must still declare the root hover colour',
  );
});

test('the 70/30 separator is drawn once, not twice', () => {
  // A seventy-thirty section draws its column separator as the `border-left`
  // (>=$break-2xl) / `border-top` (below it) on `.yds-layout__secondary`,
  // carried over from the pre-migration yds-two-column organism. The Divider
  // control renders a separate `.yds-layout__divider` element, so once both
  // respond to the toggle, turning it on would give two lines unless the
  // element stays excluded for this layout. Reported on
  // component-library-twig#707.
  const source = twig();

  const guard = source.match(/\{%\s*set layout__show_divider =([\s\S]*?)%\}/);

  assert.ok(guard, 'the layout__show_divider guard is gone');
  assert.match(
    guard[1],
    /layout__divider == 'true'/,
    'the divider must still only show when the editor turned it on',
  );
  assert.match(
    guard[1],
    /component__layout != 'seventy-thirty'/,
    "the .yds-layout__divider element must not render for 'seventy-thirty', " +
      'which draws its separator as a border on .yds-layout__secondary',
  );

  // Every render of the element must go through that guard, or the exclusion
  // is decorative.
  const renders = [...source.matchAll(/bem\('divider'/g)];
  assert.ok(renders.length > 0, 'the divider element is never rendered');
  assert.equal(
    [...source.matchAll(/layout__show_divider/g)].length - 1,
    renders.length,
    'each .yds-layout__divider render must be guarded by layout__show_divider',
  );
});

test('no dead seventy-thirty rule is left behind on the divider element', () => {
  // Once the element never renders for that layout, a rule scoped to it is
  // unreachable. Kept as a test rather than a comment so it cannot silently
  // come back.
  const dividerRule = scss().match(/\.yds-layout__divider \{([\s\S]*?)\n\}/);

  assert.ok(dividerRule, 'the .yds-layout__divider rule is gone');
  assert.doesNotMatch(
    dividerRule[1],
    /\[data-component-layout='seventy-thirty'\]/,
    'this element no longer renders for seventy-thirty, so a rule scoped to ' +
      'that layout is unreachable -- remove it',
  );
});

test('the organism is the single source of the section signature', () => {
  const source = twig();

  // The class list and every data attribute are built in one place, so a new
  // section type cannot drift into a signature of its own.
  const attrs = source.match(
    /\{% set layout__attributes = \{([\s\S]*?)\n\} %\}/,
  );

  assert.ok(attrs, 'the layout__attributes map is gone');
  [
    'data-section-theme',
    'data-component-layout',
    'data-component-padding',
    'data-component-has-divider',
    'data-component-width',
  ].forEach((attr) => {
    assert.ok(
      attrs[1].includes(attr),
      `${attr} is no longer part of the shared signature`,
    );
  });
  assert.match(
    attrs[1],
    /bem\(\s*layout__base_class,[\s\S]*?\['layout'\]/,
    "the signature must carry both the yds-layout base class and 'layout'",
  );

  // The section dial is `data-section-theme`; `data-component-theme` is the
  // BLOCK dial and maps a different set of colour slots. A section emitting it
  // puts the block colour map back on the section wrapper, which is the bug
  // YaleSites-Internal#1630 split the attribute to make impossible. Asserted
  // here rather than in `section-dial-split.test.mjs` because this is already
  // the test that owns the signature's contents.
  assert.doesNotMatch(
    attrs[1],
    /'data-component-theme':/,
    'data-component-theme belongs to blocks, not to the section signature',
  );
});

test('a layout can add its own class without hand-rolling the signature', () => {
  // One column needs `layout--onecol` alongside the shared signature: core's
  // stylesheets and both of the page's margin rules select on it. Without a
  // passthrough, that layout would have to build the class list itself, which
  // is exactly the duplication moving it onto the organism removed.
  const source = twig();

  assert.match(
    source,
    /\['layout'\]\|merge\(layout__extra_classes\|default\(\[\]\)\)/,
    'layout__extra_classes must be merged into the shared class list',
  );
});

test('a single-region layout renders no column row', () => {
  // `.yds-layout__inner` is the flex row of regions and `__primary` is a
  // column in it. One column has neither. Beyond being dead markup, __inner's
  // `> * > * { max-width: 100% }` would stop the full-bleed components a One
  // column section hosts from breaking out -- which is the documented reason
  // this layout previously refused to use the organism at all.
  const source = twig();

  assert.match(
    source,
    /\{% set layout__single_region = component__layout == 'one-column' %\}/,
    'one-column must be recognised as a single-region layout',
  );

  const single = source.match(
    /\{% if layout__single_region %\}([\s\S]*?)\{% else %\}/,
  );
  assert.ok(single, 'the single-region branch is gone');
  ["bem('inner'", "bem('primary'", "bem('secondary'", "bem('divider'"].forEach(
    (wrapper) => {
      assert.ok(
        !single[1].includes(wrapper),
        `a single-region layout must not render ${wrapper}`,
      );
    },
  );
  assert.match(
    single[1],
    /\{% block layout__primary %\}/,
    'the single-region branch must still expose the layout__primary block',
  );
});

test('one column is excluded from the default-theme section margins', () => {
  // A forward guard, not an active fix: called bare, `spacing-page-section`
  // currently emits nothing (its body is entirely behind `@if … == true`), so
  // this rule compiles away today. The exclusion matters the moment that mixin
  // is repaired -- one column's page-level margins already come from
  // `.main-content > *:first-child` and
  // `.main-content .layout.layout--onecol:last-of-type`, so section margins on
  // top would double them on every page. Pinned so a repair of the mixin
  // cannot silently regress one column.
  assert.match(
    scss(),
    /&\[data-section-theme='default'\]:not\(\[data-component-layout='one-column'\]\) \{/,
    'the default-theme section-margin rule must exclude one-column',
  );
});

/**
 * Body of a nested rule inside `.yds-layout__<region>` (secondary unless
 * given), by its selector.
 *
 * Terminates on a closing brace at the nested rule's own indentation, so the
 * media queries inside it are included rather than cutting the match short.
 */
function regionRule(selector, region = 'secondary') {
  const body = scss().match(
    new RegExp(`\\.yds-layout__${region} \\{([\\s\\S]*?)\\n\\}`),
  );
  assert.ok(body, `the .yds-layout__${region} rule is gone`);

  // `\s*` before the `&`: prettier wraps a selector over 80 characters onto
  // the next line, which the compound gated selector is.
  const escaped = selector.replace(/[[\]']/g, (c) => `\\${c}`);
  const match = body[1].match(
    new RegExp(`\\n {2}${escaped}\\s*& \\{([\\s\\S]*?)\\n {2}\\}`),
  );
  return match ? match[1] : null;
}

/** The `[data-component-layout='seventy-thirty']` selector, ungated. */
const SEVENTY_THIRTY = "[data-component-layout='seventy-thirty']";

/** The same layout, gated on the editor's Divider toggle being on. */
const SEVENTY_THIRTY_WITH_DIVIDER = `${SEVENTY_THIRTY}[data-component-has-divider='true']`;

test('the 70/30 separator is drawn only when the Divider toggle is on', () => {
  // A 70/30 used to draw its separator unconditionally, so the Divider
  // checkbox YSLayoutOptions puts on every section did nothing at all on this
  // layout -- in either direction, because `layout__show_divider` also
  // suppresses the element for it. 50/50 and 33/33/33 have always respected
  // the toggle. Requested on yalesites-project#1514.
  //
  // The gate is `[data-component-has-divider='true']` on the section root,
  // which `yds-layout.twig` already emits, compounded onto the layout
  // attribute -- both live on the same element, so a descendant combinator
  // between them would never match.
  const gated = regionRule(SEVENTY_THIRTY_WITH_DIVIDER);

  assert.ok(
    gated,
    'no seventy-thirty rule is gated on data-component-has-divider, so the ' +
      'Divider toggle cannot reach the separator',
  );
  assert.match(
    gated,
    /border-left: \$layout-divider-border;/,
    'the wide-viewport separator must use $layout-divider-border',
  );
  assert.match(
    gated,
    /border-top: \$layout-divider-border;/,
    'the stacked-viewport separator must use $layout-divider-border',
  );

  // The ungated rule keeps the column sizing and gutter, which a 70/30 needs
  // whether or not a line is drawn -- but it must draw no border, or the gate
  // above is decorative.
  const ungated = regionRule(SEVENTY_THIRTY);
  assert.ok(ungated, 'the seventy-thirty secondary rule is gone');
  assert.doesNotMatch(
    ungated,
    /border-(top|left):/,
    'a border declared outside the data-component-has-divider gate draws ' +
      'regardless of the toggle, which is the bug',
  );
});

test('the 70/30 separator spans the full section height', () => {
  // `.yds-layout__inner` sets `align-items: flex-start`, so a flex item is only
  // as tall as its own content. On a 70/30 the narrow column is usually much
  // shorter than the wide one, which left the separator covering a fraction of
  // the section instead of dividing it. `.yds-layout__divider` gets full height
  // from `align-self: stretch`; the border-drawn separator needs the same.
  //
  // It sits in the gated rule, alongside the border it exists for: with no
  // separator to span there is nothing to stretch, and leaving it ungated
  // would change the column's height for sections that draw no line.
  const gated = regionRule(SEVENTY_THIRTY_WITH_DIVIDER);

  assert.ok(gated, 'the gated seventy-thirty secondary rule is gone');
  assert.match(
    gated,
    /align-self: stretch/,
    'the seventy-thirty separator must stretch, or it stops at the short column',
  );
});

/** The flipped 70/30: the narrow column is `__primary`, on the left. */
const THIRTY_SEVENTY = "[data-component-layout='thirty-seventy']";
const THIRTY_SEVENTY_WITH_DIVIDER = `${THIRTY_SEVENTY}[data-component-has-divider='true']`;

test('the 30/70 separator is drawn once, not twice', () => {
  // Same border-drawn separator as 70/30, so the element must stay excluded.
  const guard = twig().match(/\{%\s*set layout__show_divider =([\s\S]*?)%\}/);

  assert.ok(guard, 'the layout__show_divider guard is gone');
  assert.match(
    guard[1],
    /component__layout != 'thirty-seventy'/,
    "the .yds-layout__divider element must not render for 'thirty-seventy'",
  );
});

test('the 30/70 separator is drawn only when the Divider toggle is on', () => {
  // Desktop: border-right on the narrow __primary. Mobile: border-top on
  // __secondary, which follows the narrow column once stacked.
  const primary = regionRule(THIRTY_SEVENTY_WITH_DIVIDER, 'primary');
  assert.ok(primary, 'no gated thirty-seventy __primary rule');
  assert.match(
    primary,
    /border-right: \$layout-divider-border;/,
    'the wide-viewport separator must be a border-right on __primary, drawn from $layout-divider-border',
  );

  const secondary = regionRule(THIRTY_SEVENTY_WITH_DIVIDER);
  assert.ok(secondary, 'no gated thirty-seventy __secondary rule');
  assert.match(
    secondary,
    /border-top: \$layout-divider-border;/,
    'the stacked-viewport separator must be a border-top on __secondary, drawn from $layout-divider-border',
  );

  [regionRule(THIRTY_SEVENTY, 'primary'), regionRule(THIRTY_SEVENTY)].forEach(
    (ungated) => {
      assert.ok(ungated, 'an ungated thirty-seventy column rule is gone');
      assert.doesNotMatch(
        ungated,
        /border-(top|right|left):/,
        'a border outside the data-component-has-divider gate ignores the toggle',
      );
    },
  );
});

test('the 30/70 separator spans the full section height', () => {
  const gated = regionRule(THIRTY_SEVENTY_WITH_DIVIDER, 'primary');

  assert.ok(gated, 'the gated thirty-seventy __primary rule is gone');
  assert.match(
    gated,
    /align-self: stretch/,
    'the thirty-seventy separator must stretch, or it stops at the short column',
  );
});

test('the link grid treats the 30/70 narrow column like the 70/30 one', () => {
  // The narrow column is __secondary on 70/30 and __primary on 30/70.
  const linkGrid = readFileSync(
    new URL(
      '../../../02-molecules/link-grid/_yds-link-grid.scss',
      import.meta.url,
    ),
    'utf8',
  );

  assert.match(
    linkGrid,
    /\.yds-layout\[data-component-layout='thirty-seventy'\] \.yds-layout__primary &/,
    'the narrow-column link grid rule must cover thirty-seventy __primary',
  );
});

test('each 30/70 column has the display type of its 70/30 counterpart', () => {
  // `.yds-layout__secondary` is a flex column and `.yds-layout__primary` is a
  // block, so on 70/30 the narrow column is flex and the wide one is block.
  // 30/70 swaps which region is narrow, so it must swap display too, or
  // margin collapsing and auto-margin widths differ from 70/30.
  const narrow = regionRule(THIRTY_SEVENTY, 'primary');
  assert.ok(narrow, 'the thirty-seventy __primary rule is gone');
  assert.match(
    narrow,
    /^\s*display: flex;/m,
    'the 30/70 narrow __primary must be flex, like the 70/30 narrow column',
  );

  const wide = regionRule(THIRTY_SEVENTY);
  assert.ok(wide, 'the thirty-seventy __secondary rule is gone');
  assert.match(
    wide,
    /^\s*display: block;/m,
    'the 30/70 wide __secondary must be block, like the 70/30 wide column',
  );
});

test('70/30 and 30/70 separators match the 50/50 divider element', () => {
  // YaleSites-Internal#1830: the border-drawn separators used
  // `--color-divider` at `--thickness-divider` (grey, 1px in an uncolored
  // section) while `.yds-layout__divider` uses the section foreground at
  // `--border-thickness-2`. One shared variable keeps all four in step.
  const source = scss();

  assert.match(
    readFileSync(new URL('../_layout-divider.scss', import.meta.url), 'utf8'),
    /^\$layout-divider-border: var\(--border-thickness-2\) solid\s+var\(--color-section-foreground, var\(--color-layout-border\)\);$/m,
    '$layout-divider-border must be thickness-2 in the section foreground',
  );
  assert.equal(
    source.match(/border-(left|right|top): \$layout-divider-border;/g)?.length,
    4,
    'four separators (70/30 left + top, 30/70 right + top) must use it',
  );
  assert.doesNotMatch(
    source,
    /border-(left|right|top): var\(--thickness-divider\)/,
    'no column separator may still use --thickness-divider',
  );
  assert.doesNotMatch(
    source,
    /border-(left|right|top):[^;]*--color-divider/,
    'no column separator may still be drawn from --color-divider',
  );
});

test('a themed section contains its children margins', () => {
  // An unpadded themed section (No padding, or Page Meta) otherwise lets its
  // first child's margin collapse through, showing as a white strip around the
  // color (YaleSites-Internal#1837). Scoped to themed sections so unthemed
  // layout is unchanged.
  const source = scss().replace(/\/\/.*$/gm, '');
  const themed = source.match(
    /&\[data-section-theme\]:not\(\[data-section-theme='default'\]\)\s*\{([\s\S]*?)\n {2}\}/,
  );
  assert.ok(themed, 'themed section block not found');
  assert.match(themed[1], /^\s{4}display: flow-root;$/m);
  assert.equal(source.match(/display: flow-root;/g)?.length, 1);
});

test('a themed Page Meta without breadcrumbs paints its top spacing', () => {
  // flow-root stops the top margin collapsing with the first child's, so the
  // margin must become padding inside the band (YaleSites-Internal#1837).
  const source = expandPaintSurface(
    readFileSync(
      new URL('../../../04-page-layouts/page-layouts.scss', import.meta.url),
      'utf8',
    ),
  ).replace(/\/\/.*$/gm, '');
  const block = source.match(
    /\.page-meta:not\(:has\(\.breadcrumbs__wrapper\)\)\[data-section-theme\]:not\(\s*\[data-section-theme='default'\]\s*\) \{([\s\S]*?)\n\}/,
  );
  assert.ok(block, 'themed Page Meta without breadcrumbs block not found');
  assert.match(block[1], /^\s{2}margin-top: 0;$/m);
  assert.match(block[1], /^\s{2}padding-top: /m);
  assert.match(block[1], /:first-child \.page-title\s*\{\s*margin-top: 0;/);
});

test('a themed Page Meta moves its last margin onto the band', () => {
  // flow-root would keep the band's last margin inside it (the title's bottom
  // margin, or with the title hidden the top margin of the empty block after
  // the breadcrumbs), so the next section's first top margin stops collapsing
  // into it and content below drops 17-20px (YaleSites-Internal#1837). The
  // margin must sit on the band, painted by a shadow of the same size.
  const source = expandPaintSurface(
    readFileSync(
      new URL('../../../04-page-layouts/page-layouts.scss', import.meta.url),
      'utf8',
    ),
  ).replace(/\/\/.*$/gm, '');
  const block = source.match(
    /\.page-meta\[data-section-theme\]:not\(\[data-section-theme='default'\]\):has\(\s*\.page-title:not\(\.visually-hidden\),\s*\.breadcrumbs__wrapper\s*\) \{([\s\S]*?)\n\}/,
  );
  assert.ok(block, 'themed Page Meta bottom-margin block not found');
  assert.match(
    block[1],
    /^\s{2}--page-meta-bottom-space: var\(--spacing-page-inner\);$/m,
  );
  assert.match(
    block[1],
    /^\s{2}margin-bottom: var\(--page-meta-bottom-space\);$/m,
  );
  assert.match(
    block[1],
    /^\s{2}box-shadow: 0 var\(--page-meta-bottom-space\) 0 var\(--color-section-background\);$/m,
  );
  assert.match(
    block[1],
    /\.layout__region--content \.page-title\s*\{\s*margin-bottom: 0;/,
  );
  // Hidden or visually hidden title: the spacer's top margin moves instead.
  assert.match(
    block[1],
    /&:not\(:has\(\.page-title:not\(\.visually-hidden\)\)\) \{[\s\S]*\.breadcrumbs__wrapper \+ :not\(\.page-title\) \{\s*margin-top: 0;/,
  );
  // Only when the title block directly follows the breadcrumbs: with the book
  // nav between them there is no spacer margin to move, so the band must not
  // add one (the media queries sit inside the :has(), never outside it).
  assert.match(
    block[1],
    /&:has\(\.breadcrumbs__wrapper \+ :last-child\) \{\s*@media \(max-width: tokens\.\$break-l\) \{\s*--page-meta-bottom-space: var\(--size-spacing-8\);\s*\}\s*@media \(max-width: tokens\.\$break-s\) \{\s*--page-meta-bottom-space: var\(--size-spacing-7\);/,
  );
  assert.doesNotMatch(
    block[1],
    /&:not\(:has\(\.page-title:not\(\.visually-hidden\)\)\) \{\s*--page-meta-bottom-space: var\(--size-spacing-0\);\s*@media/,
  );
  // That margin is 0 on wide screens, so the shadow paints at least
  // --spacing-page-inner, and an uncolored next section covers any overrun
  // with the page background.
  assert.match(
    block[1],
    /&:has\(\+ \*\) \{\s*box-shadow: 0\s+max\(var\(--page-meta-bottom-space\), var\(--spacing-page-inner\)\) 0\s+var\(--color-section-background\);/,
  );
  assert.match(
    block[1],
    /\+ :is\(:not\(\[data-section-theme\]\), \[data-section-theme='default'\]\) \{\s*background-color: var\(--color-background\);/,
  );
});

// YaleSites-Internal#2100: a 70/30 must look like the pre-migration
// yds-two-column on pages that already exist.
test('a region marked empty is not drawn', () => {
  const src = twig();
  // `|default(true)` returns true for an explicit false, so it must not be used.
  assert.doesNotMatch(src, /layout__has_(primary|secondary)\|default/);
  assert.match(
    src,
    /\{% if layout__has_primary \?\? true %\}\s*<div \{\{ bem\('primary'/,
  );
  assert.match(
    src,
    /\{% if layout__has_secondary \?\? true %\}\s*<div \{\{ bem\('secondary'/,
  );
});

test('a 70/30 and a 30/70 row have no gap on top of the narrow column margin', () => {
  assert.match(
    scss(),
    /\[data-component-layout='seventy-thirty'\] > &,\s*\[data-component-layout='thirty-seventy'\] > & \{\s*@media \(min-width: \$break-layout-layout\) \{\s*gap: 0;/,
  );
});

test('No top and No padding drop the top margin of an uncolored 70/30', () => {
  const src = scss();
  assert.match(
    src,
    /\[data-component-layout='seventy-thirty'\]\[data-component-padding='no-top'\]\s*> &,\s*\[data-section-theme='default'\]\[data-component-layout='seventy-thirty'\]\[data-component-padding='no-padding'\]\s*> & \{\s*margin-block-start: 0;/,
  );
});

test('a 70/30 does not step its headings down', () => {
  const src = scss();
  ['h2', 'h3', 'h4'].forEach((tag) => {
    const block = src.match(new RegExp(`\\n${tag} \\{([^}]*)\\}`));
    assert.ok(block, `${tag} heading block exists`);
    assert.doesNotMatch(block[1], /seventy-thirty/);
    assert.match(block[1], /thirty-seventy/);
  });
});

test('an uncolored 70/30 has no inner padding, as before the migration', () => {
  assert.match(
    scss(),
    /\[data-section-theme='default'\]\[data-component-layout='seventy-thirty'\] > & \{\s*padding-block: 0;/,
  );
});

test('an uncolored 70/30 top margin switches at 992px through the page-section token', () => {
  const block = scss().match(
    /\[data-section-theme='default'\]\[data-component-layout='seventy-thirty'\] > & \{([\s\S]*?)\n {2}\}/,
  );
  assert.ok(block, 'uncolored 70/30 rule not found');
  assert.match(block[1], /margin-block-start: var\(--spacing-page-section\);/);
  assert.doesNotMatch(block[1], /break-m/);
});

test('the first uncolored 70/30 right after an uncolored page meta has no top margin', () => {
  assert.match(
    scss(),
    /\.page-meta:not\(\[data-section-theme\]:not\(\[data-section-theme='default'\]\)\)\s*\+ \[data-section-theme='default'\]\[data-component-layout='seventy-thirty'\]\s*> & \{\s*margin-block-start: 0;/,
  );
});

test('an uncolored 70/30 right after a padded 30/70 adds no top margin', () => {
  assert.match(
    scss(),
    /\[data-section-theme='default'\]\[data-component-layout='thirty-seventy'\]:not\(\s*\[data-component-padding='no-bottom'\],\s*\[data-component-padding='no-padding'\]\s*\)\s*\+ \[data-section-theme='default'\]\[data-component-layout='seventy-thirty'\]\s*> & \{\s*@media \(min-width: \$break-layout-layout\) \{\s*margin-block-start: 0;/,
  );
});

test('a padded 30/70 before an uncolored 70/30 drops its bottom padding when stacked', () => {
  assert.match(
    scss(),
    /\[data-component-layout='thirty-seventy'\]:not\(\s*\[data-component-padding='no-bottom'\],\s*\[data-component-padding='no-padding'\]\s*\):has\(\s*\+ \[data-section-theme='default'\]\[data-component-layout='seventy-thirty'\]\s*\)\s*> & \{\s*@media \(max-width: \$break-layout-layout-max\) \{\s*padding-block-end: 0;/,
  );
});

test('the page title bottom margin is dropped above a first uncolored 70/30', () => {
  const css = readFileSync(
    new URL('../../../04-page-layouts/page-layouts.scss', import.meta.url),
    'utf8',
  );
  assert.match(
    css,
    /\.page-meta:not\(\[data-section-theme\]:not\(\[data-section-theme='default'\]\)\):has\(\s*\+ \[data-section-theme='default'\]\[data-component-layout='seventy-thirty'\]\s*\)\s*\.page-title \{\s*margin-bottom: 0;/,
  );
});
