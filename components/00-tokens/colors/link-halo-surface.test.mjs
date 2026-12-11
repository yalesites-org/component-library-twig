/**
 * The link halo follows the paint, in one place (YaleSites-Internal#2460).
 *
 * Links draw a ring of zero-blur text-shadows in `--color-text-shadow` so the
 * animated underline appears to skip descenders. The ring only disappears into
 * the background when it is the colour actually painted behind the link, and
 * that colour can come from the page, a section, a component or a hover state.
 * For years each surface set the halo by hand, and every one that forgot drew
 * a smeared, bold-looking link (YaleSites-Internal#1614, #1938).
 *
 * Now the halo is set by the same mixin that paints: `paint-surface` in
 * `_surface-contract.scss` emits `background-color` and `--color-text-shadow`
 * in one declaration block, so they share a selector, specificity and media
 * query and cannot drift apart. These tests keep it that way:
 *
 * 1. No stylesheet under `components/` paints a background by hand.
 * 2. No stylesheet sets `--color-text-shadow` by hand; `link-halo` is the one
 *    escape hatch, for a backdrop painted by a pseudo-element or an image.
 * 3. In the compiled bundle, every solid paint, including any that arrives
 *    through a mixin from a package, carries the matching halo.
 * 4. The mixins emit what the contract says.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parse } from 'postcss';
import * as sass from 'sass';

import { readAllScss, stripComments } from './foreground-purity.mjs';
import { expandPaintSurface, splitArguments } from './paint-surface.mjs';

const repoRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../../..',
);

const sassOptions = {
  loadPaths: [repoRoot, path.join(repoRoot, 'node_modules')],
  importers: [
    {
      findFileUrl(url) {
        return url.startsWith('~')
          ? pathToFileURL(path.join(repoRoot, 'node_modules', url.slice(1)))
          : null;
      },
    },
  ],
  quietDeps: true,
  logger: sass.Logger.silent,
};

/** Values that paint nothing. */
const CLEAR = /^(transparent|none|inherit|initial|unset)$/;

/**
 * Every line of every component stylesheet matching `pattern`, as
 * `path:line: text`, comments stripped.
 */
function findInSource(pattern) {
  return readAllScss().flatMap(([file, source]) =>
    stripComments(source)
      .split('\n')
      .flatMap((line, index) =>
        pattern.test(line) ? [`${file}:${index + 1}: ${line.trim()}`] : [],
      ),
  );
}

test('no stylesheet paints a background by hand', () => {
  const raw = findInSource(/(?:^|[\s;{])background(?:-color)?\s*:/);

  assert.deepEqual(
    raw,
    [],
    `Paint with \`@include tokens.paint-surface(<colour>)\` (or ` +
      `\`paint-surface(<colour>, background)\` for the shorthand). It sets the ` +
      `link halo with the paint, so links inside get descender gaps in the ` +
      `right colour (YaleSites-Internal#2460):\n${raw.join('\n')}`,
  );
});

test('no stylesheet sets the link halo colour by hand', () => {
  const raw = findInSource(/--color-text-shadow\s*:/).filter(
    (hit) => !hit.startsWith('components/00-tokens/colors/_surface-contract'),
  );

  assert.deepEqual(
    raw,
    [],
    `\`--color-text-shadow\` follows the paint: \`paint-surface\` sets it. For a ` +
      `backdrop this block cannot paint itself (a pseudo-element or an image) ` +
      `use \`@include tokens.link-halo(<colour>)\` and say why ` +
      `(YaleSites-Internal#2460):\n${raw.join('\n')}`,
  );
});

test('every solid paint in the compiled bundle carries a matching halo', () => {
  const root = parse(
    sass.compile(path.join(repoRoot, 'components/style.scss'), sassOptions).css,
  );
  const missing = [];
  let paints = 0;

  root.walkRules((rule) => {
    const declarations = rule.nodes.filter((node) => node.type === 'decl');
    const halo = declarations.filter(
      (node) => node.prop === '--color-text-shadow',
    );

    declarations
      .filter((node) => /^background(-color)?$/.test(node.prop))
      .filter((node) => !CLEAR.test(node.value))
      .forEach((paint) => {
        paints += 1;
        const matches = halo.some(
          (node) =>
            node.value === paint.value && node.important === paint.important,
        );
        if (!matches) {
          missing.push(`${rule.selector} { ${paint.prop}: ${paint.value} }`);
        }
      });
  });

  // Guards the walk itself: the library paints well over a hundred surfaces.
  assert.ok(paints > 100, `only ${paints} paints found -- is the walk broken?`);
  assert.deepEqual(missing, [], missing.join('\n'));

  // A halo is one flat colour. An image or gradient paint has no single
  // colour, so it must not be handed to the halo (use `link-halo` instead).
  const notAColour = [];
  root.walkDecls('--color-text-shadow', (node) => {
    if (/url\(|gradient\(/.test(node.value)) {
      notAColour.push(`${node.parent.selector} { ${node.value} }`);
    }
  });
  assert.deepEqual(notAColour, [], notAColour.join('\n'));

  // Registered, so an undefined `var()` in a paint leaves the halo inherited
  // rather than resetting it to the white fallback.
  let registered = null;
  root.walkAtRules('property', (rule) => {
    if (rule.params === '--color-text-shadow') registered = rule.toString();
  });
  assert.ok(
    registered,
    '--color-text-shadow must be registered with @property',
  );
  assert.match(registered, /inherits:\s*true/);
  assert.match(registered, /syntax:\s*['"]<color>['"]/);
});

/**
 * Pseudo-element backdrops. `paint-surface` hands the halo to the rule that
 * paints, but a `::before`/`::after` overlay paints behind text that belongs to
 * its owner, so the owner must name the halo itself with `link-halo`. A rule
 * that paints a positioned pseudo-element is flagged unless the owner sets
 * `--color-text-shadow` or the rule carries a loud comment
 * `/* link-halo: none needed - <reason> *\/` (a `//` comment does not survive
 * compilation, so it cannot be seen).
 */
const PSEUDO_END = /(::?(?:before|after))$/;
const OPT_OUT = /link-halo:\s*none needed\s*[-:–—]?\s*\S/;

/**
 * Flags every rule in `root` that paints a positioned `::before`/`::after`
 * whose owning selector sets no `--color-text-shadow`.
 */
function findUnhaloedPseudoPaints(root) {
  // `inherit` is what a clear paint emits: it hands the halo back, so it names nothing.
  const haloOwners = new Set();
  root.walkRules((rule) => {
    if (
      rule.nodes.some(
        (n) =>
          n.type === 'decl' &&
          n.prop === '--color-text-shadow' &&
          n.value !== 'inherit',
      )
    ) {
      rule.selectors.forEach((selector) => haloOwners.add(selector));
    }
  });

  const flagged = [];
  root.walkRules((rule) => {
    const decls = rule.nodes.filter((n) => n.type === 'decl');
    const paints = decls.some(
      (n) => /^background(-color)?$/.test(n.prop) && !CLEAR.test(n.value),
    );
    const positioned = decls.some(
      (n) => n.prop === 'position' && /^(absolute|fixed)$/.test(n.value),
    );
    if (!paints || !positioned) return;
    if (rule.nodes.some((n) => n.type === 'comment' && OPT_OUT.test(n.text))) {
      return;
    }

    rule.selectors
      .filter((selector) => PSEUDO_END.test(selector))
      .filter((selector) => !haloOwners.has(selector.replace(PSEUDO_END, '')))
      .forEach((selector) => flagged.push(selector));
  });
  return flagged;
}

test('a positioned pseudo-element paint needs its owner to set a link halo', () => {
  const root = parse(
    sass.compile(path.join(repoRoot, 'components/style.scss'), sassOptions).css,
  );
  const flagged = findUnhaloedPseudoPaints(root);

  assert.deepEqual(
    flagged,
    [],
    `These paint a positioned \`::before\`/\`::after\` but the owning selector ` +
      `sets no link halo, so links over the overlay draw a wrong-coloured ring. ` +
      `Add \`@include tokens.link-halo(<the painted colour>)\` to the owner, or ` +
      `\`/* link-halo: none needed - <reason> */\` inside the painting rule ` +
      `if no text sits over it (YaleSites-Internal#2470):\n${flagged.join(
        '\n',
      )}`,
  );
});

test('the pseudo-element guard catches a missing halo and honours opt-outs', () => {
  const check = (scss) =>
    findUnhaloedPseudoPaints(parse(sass.compileString(scss, sassOptions).css));
  const overlay = `position: absolute; background-color: red;`;

  assert.deepEqual(
    check(`.a { position: relative; &::before { ${overlay} } }`),
    ['.a::before'],
  );
  assert.deepEqual(
    check(`.a { --color-text-shadow: red; &::after { ${overlay} } }`),
    [],
  );
  assert.deepEqual(
    check(`.a::before { ${overlay} } .a { --color-text-shadow: red; }`),
    [],
  );
  assert.deepEqual(
    check(`.a { --color-text-shadow: inherit; } .a::before { ${overlay} }`),
    ['.a::before'],
    'a clear paint hands the halo back, so it does not count',
  );
  assert.deepEqual(
    check(
      `.a::before { /* link-halo: none needed - divider line */ ${overlay} }`,
    ),
    [],
  );
  assert.deepEqual(
    check(`.a::before { /* link-halo: none needed */ ${overlay} }`),
    ['.a::before'],
    'an opt-out must give a reason',
  );
  assert.deepEqual(
    check(`.a::before { position: static; background-color: red; }`),
    [],
  );
});

test('paint-surface paints and sets the same halo; a clear hands it back', () => {
  const { css } = sass.compileString(
    `@use 'components/00-tokens/colors/surface-contract' as surface;
    .solid { @include surface.paint-surface(var(--a, var(--b))); }
    .short { @include surface.paint-surface(#123456, background); }
    .loud { @include surface.paint-surface(var(--a) !important); }
    .clear { @include surface.paint-surface(transparent); }
    .none { @include surface.paint-surface(none, background); }
    .named { @include surface.link-halo(transparent); }`,
    sassOptions,
  );
  const rules = {};
  parse(css).walkRules((rule) => {
    rules[rule.selector] = Object.fromEntries(
      rule.nodes.map((node) => [
        node.prop,
        `${node.value}${node.important ? ' !important' : ''}`,
      ]),
    );
  });

  assert.deepEqual(rules['.solid'], {
    'background-color': 'var(--a, var(--b))',
    '--color-text-shadow': 'var(--a, var(--b))',
  });
  assert.deepEqual(rules['.short'], {
    background: '#123456',
    '--color-text-shadow': '#123456',
  });
  assert.deepEqual(rules['.loud'], {
    'background-color': 'var(--a) !important',
    '--color-text-shadow': 'var(--a) !important',
  });
  assert.deepEqual(rules['.clear'], {
    'background-color': 'transparent',
    '--color-text-shadow': 'inherit',
  });
  assert.deepEqual(rules['.none'], {
    background: 'none',
    '--color-text-shadow': 'inherit',
  });
  assert.deepEqual(rules['.named'], { '--color-text-shadow': 'transparent' });
});

test('expandPaintSurface reads a call as the declaration it emits', () => {
  assert.equal(
    expandPaintSurface(
      '  @include tokens.paint-surface(\n    var(--a, var(--b))\n  );',
    ),
    '  background-color: var(--a, var(--b));',
  );
  assert.equal(
    expandPaintSurface('@include surface.paint-surface(none, background);'),
    'background: none;',
  );
  assert.deepEqual(splitArguments('var(--a, var(--b))'), {
    value: 'var(--a, var(--b))',
    property: 'background-color',
  });
});
