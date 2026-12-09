# Centralizing the link halo (YaleSites-Internal#2460)

**TL;DR:** The halo breaks because `--color-text-shadow` is an alias that is
evaluated where it is declared, then inherited as a fixed color. Every surface
must redeclare it. Recommended fix: the link reads one surface variable at the
point of use (`--color-surface`), and a single surface mixin sets the
background and that variable together. The halo looks identical to today. This
ticket applies nothing; follow-ups are drafted below.

## Why it breaks today

`--color-text-shadow: var(--color-background)` resolves on the element that
declares it. Declared on `:root` or a theme, the computed value (a color) is
inherited by every descendant. A nested surface that changes
`--color-background` but does not redeclare `--color-text-shadow` keeps the
outer color, so the halo no longer matches. A search finds the property in 38
files under `components/`, with about 70 declarations. Only 7 equal
`var(--color-background)`. The rest point at other surface variables
(`--color-slot-*`, `--color-card-single-bg`, `--modal-caption-surface` and so
on), so "just alias the background" does not cover most surfaces.

## Options

|                                   | A. Status quo plus guard                           | B. Link reads `--color-background`                                                                     | C. Link reads `--color-surface`, set by one surface mixin (recommended)                                                                               | D. Draw the underline without a halo                                  |
| --------------------------------- | -------------------------------------------------- | ------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| Idea                              | Keep per-surface overrides, keep the slow CI check | Use `var(--color-background, white)` in the text-shadow stack, resolved on the link                    | Same use-site resolution, but a new variable that every surface sets through one mixin together with `background-color`                               | Mask the underline against glyphs instead of painting a matching halo |
| Stylesheets touched               | 0                                                  | `_yds-text-link.scss` plus about 15 files that paint with other variables                              | `_yds-text-link.scss`, the mixin, about 35 surface stylesheets (in grouped follow-ups)                                                                | Text Link atom plus every underline mixin                             |
| Visual change risk                | None                                               | Low where `--color-background` is already right; wrong halo wherever a surface paints another variable | Low: the value is the painted color by construction                                                                                                   | High: different rendering of underline and hover slide                |
| A surface that forgets to opt in  | Smeared halo (the bug)                             | Smeared halo if it paints a variable other than `--color-background`                                   | Falls back to white. Wrong on dark surfaces, but a stylelint rule can forbid raw `background-color` outside the mixin, so it fails in seconds at lint | Not applicable                                                        |
| Keeps hover slide and AA contrast | Yes                                                | Yes                                                                                                    | Yes                                                                                                                                                   | Needs rework, so out of scope                                         |

**Rejected:** D changes how links look, which the ticket rules out. A is the
problem. B alone fixes the root-alias class of bug but not the majority of
surfaces, so it is the first step of C rather than an alternative.

## Recommendation: option C

1. The link's text-shadow stack uses
   `var(--color-surface, var(--color-background, var(--color-basic-white)))`.
   Because `var()` is resolved on the link, the nearest surface always wins.
2. One mixin, `surface($color)`, sets `background-color: $color` and
   `--color-surface: $color` together. Surfaces call it instead of setting a
   background by hand.
3. `--color-text-shadow` stays as a deliberate override only
   (`transparent` for theme six and images). The per-surface aliases are
   deleted as each group migrates.
4. A stylelint rule flags `background`/`background-color` on selectors that
   hold links unless set through the mixin. This replaces the browser-based
   CI check with a check that runs in seconds.

### The halo is the true background, whichever layer paints it

The target is the color actually behind the text, which can come from any
layer: the component, the section, or the page. The design handles this
because `--color-surface` inherits and only a layer that paints sets it:

- A transparent layer sets nothing, so the link sees the next layer up.
- A component inside a section picks up the section color; a component that
  paints its own color (card, callout) overrides it for everything inside.
- The page layer is the root of the chain. The `:root` default for
  `--color-surface` is the page background token, not a hard-coded white, so a
  site with a non-white page color gets the right halo with no opt-in.
- A layer that paints without the mixin is the only way to get it wrong, which
  is what the stylelint rule in step 4 catches.

CSS has no way to read the computed backdrop of an element, so a mixin is the
closest to "always the real background". Known gaps: a translucent layer
(the halo is one flat color, so the mixin should be given the composited
color), and a gradient or image behind the text (no single color is correct;
those surfaces keep an explicit override, which is the `transparent` case
above or a nearest-solid-color choice made per component).

The look to keep is the first variant in the yale-ui-cl#182 screenshot
(`screenshots/pr-182/round-1/01-white-page-three-ways.png`): a halo on a white
page, with the underline breaking around the tails of j, g, p, q and y.
The halo color is not always white: it must be the rendered background the link
sits on (gray, dark, colored, or any component, section, or page layer), which
the prototype rows below show. Options that move or remove the underline (the
other two variants) are out of scope.

### Evidence it matches today

[prototype.html](prototype.html) renders the real halo stack on white, gray
(`#e6e6e6`), dark (`#00356b`) and colored (`#f2c94c`) surfaces in three rows
([prototype.png](prototype.png)), then compares the computed halo color to the
computed surface color in a browser (Chromium via Playwright):

| Row                                | white | gray         | dark         | colored      |
| ---------------------------------- | ----- | ------------ | ------------ | ------------ |
| Today, surface opted in            | match | match        | match        | match        |
| Today, surface forgot the override | match | **mismatch** | **mismatch** | **mismatch** |
| Proposed                           | match | match        | match        | match        |

The proposed row is pixel-identical to the opted-in row. Hover animation and
contrast are unchanged because only the shadow color source changes; the
underline, offsets and link color rules are untouched.

The underline offset in the prototype (`1.03em`, Arial) is tuned so the line
crosses the tails, as in the reference. The real link uses the
`underline-slide-start` offset with the site fonts, so the gap positions in
Storybook will differ slightly. Only the halo color is under test.

**Limits of this evidence:** the page uses the halo stack and the surface
colors, not the real Storybook stories. Proving it on each component is what
the follow-up checks below are for. Contrast was not re-measured here.

## Follow-up tickets (drafts, not filed)

Each is a component-library-twig change, labeled `design-system`.

1. **Add `--color-surface` and the `surface()` mixin; switch the link to read
   it.** Default `--color-surface` on `:root` to the page background token.
   Touches `_yds-text-link.scss`, a new mixin in `00-tokens`, and the
   tokens that set `--color-background`
   (`_color-basic-themes.scss`, `_color-component-themes.scss`). Done when the
   Storybook halo check reports no new failures against the current baseline.
2. **Migrate layout and section dials.** `_yds-layout.scss`, `_yds-tabs.scss`,
   `_site-in-this-section.scss`, `_yds-secondary-nav.scss`.
3. **Migrate cards.** `custom-card`, `reference-card`,
   `directory-listing-card`, `search-result`.
4. **Migrate callouts and banners.** `callout`, `wrapped-callout`,
   `quote-callout`, `inline-message`, `alert`, `action-banner`.
5. **Migrate media and spotlight blocks.** `text-with-image`,
   `content-spotlight-portrait`, `taxonomy-display`, `wrapped-image`,
   `image`, `media-grid-modal`.
6. **Migrate navigation, footer, header, and the rest.** `site-header`,
   `site-footer`, `quick-links`, `link-grid`, `link-skip`, `accordion`,
   `profile-meta`, `facts-and-figures-group`, `text-field`.
7. **Add the stylelint rule** that forbids hand-set backgrounds on link-holding
   selectors.
8. **Remove the halo CI check (last).** Only after 1 to 7 are merged and no
   stylesheet sets `--color-text-shadow` by hand other than the intentional
   `transparent` cases.

### Removal list for ticket 8

- `.github/workflows/test.yml`: the `Check link halos and contrast` step.
- `package.json`: the `test:link-halo` script.
- `components/_storybook/`: `check-link-halo.mjs`, `link-halo.mjs`,
  `link-halo-page.mjs`, `link-halo-scope.mjs` and their `*.test.mjs` files
  (`link-halo.test.mjs`, `link-halo-page.test.mjs`,
  `link-halo-scope.test.mjs`).
- `components/_storybook/link-halo-baseline.json` (6,591 recorded failures).
- The `Link halo check` section of `components/_storybook/TESTING.md`.
- Tests that assert the old alias shape, for example
  `components/03-organisms/layout/layout/yds-layout.test.mjs` and
  `section-dial-split.test.mjs`.

### How we know the fix is complete

- A search for `--color-text-shadow:` finds only the documented intentional
  overrides.
- The halo check, run one last time before removal, reports zero failures
  across all components (not just no new ones).
- The new stylelint rule passes on `develop`.

### After removal

Confirm the CI `test` check passes. Record the time saved: the halo step is
documented as about 2 minutes locally at 4 workers, and it also needs the built
Storybook, which `test` already produces, so the saving is the step itself.
Measure it from a before and after run rather than trusting that estimate.

## yale-ui-cl

The approach is plain CSS custom properties with use-site resolution, so it
carries over to yale-ui-cl (yalesites-org/yale-ui-cl#182, #183) if that library
keeps the halo. It has not been checked against that repo's surfaces, so treat
it as likely, not confirmed.
