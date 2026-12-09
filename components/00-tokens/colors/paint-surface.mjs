/**
 * Read `paint-surface` calls as the declarations they compile to
 * (YaleSites-Internal#2460).
 *
 * Every background in the library is painted through the `paint-surface` mixin
 * in `_surface-contract.scss`, so a source scan that looks for
 * `background-color: ...` sees none. The structural gates in this directory and
 * the component tests ask what a block paints, so they read the source through
 * `expandPaintSurface` first: one place that knows the mixin's shape, instead
 * of every regex learning it.
 *
 * Only the paint is expanded, not the `--color-text-shadow` the mixin also
 * sets. Nothing outside `link-halo-surface.test.mjs` asks about the halo, and
 * that test reads the raw source on purpose.
 */

/**
 * `@include <ns>.paint-surface(<value>[, <property>]);` -- the value may hold
 * nested `var()` calls, so it is matched up to the last `)` before the `;`.
 */
const PAINT_SURFACE =
  /@include\s+(?:[\w-]+\.)?paint-surface\(\s*([\s\S]*?)\s*\)\s*;/g;

/**
 * Split the mixin's arguments into the value and the optional property. The
 * property is the last top-level argument when it is `background`; anything
 * else is part of the value (a `var(--a, var(--b))` fallback has commas too).
 *
 * @param {string} args The text between the mixin's parentheses.
 * @return {{value: string, property: string}} The value and the property.
 */
export function splitArguments(args) {
  let depth = 0;
  let lastTopLevelComma = -1;

  [...args].forEach((char, index) => {
    if (char === '(') depth += 1;
    if (char === ')') depth -= 1;
    if (char === ',' && depth === 0) lastTopLevelComma = index;
  });

  const tail = args.slice(lastTopLevelComma + 1).trim();
  if (lastTopLevelComma >= 0 && /^background(-color)?$/.test(tail)) {
    return {
      value: args.slice(0, lastTopLevelComma).trim(),
      property: tail,
    };
  }

  return { value: args.trim(), property: 'background-color' };
}

/**
 * Rewrite each `paint-surface` call as the background declaration it emits,
 * on one line, so a line-based scan reads it as it reads a hand-written one.
 *
 * @param {string} source SCSS source.
 * @return {string} The source with every call expanded.
 */
export function expandPaintSurface(source) {
  return source.replace(PAINT_SURFACE, (call, args) => {
    const { value, property } = splitArguments(args);
    return `${property}: ${value.replace(/\s*\n\s*/g, ' ')};`;
  });
}
