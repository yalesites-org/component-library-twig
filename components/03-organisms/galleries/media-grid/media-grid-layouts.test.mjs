/**
 * Markup contract for the Gallery layouts (YaleSites-Internal#2551).
 *
 * Run with the Node test runner:
 *   node --test components/03-organisms/galleries/media-grid/media-grid-layouts.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import Twig from 'twig';
import { setupTwig, namespaces } from '../../../_storybook/setup-twig.mjs';

setupTwig(Twig);

const TEMPLATE = '@organisms/galleries/media-grid/yds-media-grid.twig';
const ALTS = ['First photo', 'Second photo', 'Third photo'];

const render = (context) =>
  Twig.twig({
    data: `{% include "${TEMPLATE}" %}`,
    namespaces,
    async: false,
  }).render({
    media_grid__variation: 'interactive',
    media_grid__heading: 'Commencement',
    media_grid__items: ALTS.map((alt) => ({
      output_image_tag: true,
      image__src: 'photo.png',
      image__alt: alt,
      media_grid__modal__text: `Caption for ${alt}`,
    })),
    ...context,
  });

const buttons = (html) =>
  [...html.matchAll(/<button[^>]*media-grid__image[\s\S]*?<\/button>/g)].map(
    ([button]) => button,
  );

['uncropped', 'feature'].forEach((layout) => {
  test(`${layout}: each photo is one button, in the order given`, () => {
    const out = render({ media_grid__layout: layout });
    const found = buttons(out);

    assert.match(out, new RegExp(`data-media-grid-layout="${layout}"`));
    assert.equal(found.length, ALTS.length);
    ALTS.forEach((alt, index) => assert.ok(found[index].includes(alt)));
  });

  test(`${layout}: a button reads "View full size:" before the alt text`, () => {
    const [first] = buttons(render({ media_grid__layout: layout }));

    assert.ok(first.indexOf('View full size:') > -1);
    assert.ok(first.indexOf('View full size:') < first.indexOf(ALTS[0]));
    assert.doesNotMatch(first, /Open this image in a modal/);
  });

  test(`${layout}: keeps the captions in the full-screen viewer`, () => {
    const out = render({ media_grid__layout: layout });

    assert.match(out, /role="dialog"/);
    ALTS.forEach((alt) => assert.ok(out.includes(`Caption for ${alt}`)));
  });
});

test('logos: plain images with no button, viewer or open icon', () => {
  const out = render({ media_grid__layout: 'logos' });

  assert.match(out, /data-media-grid-layout="logos"/);
  assert.match(out, /data-media-grid-variation="basic"/);
  assert.equal(buttons(out).length, 0);
  assert.doesNotMatch(out, /role="dialog"|media-grid__maximize/);
  ALTS.forEach((alt) => assert.ok(out.includes(`alt="${alt}"`)));
  assert.doesNotMatch(out, /Caption for/);
});

[undefined, '', 'grid', 'nonsense'].forEach((layout) => {
  test(`layout ${JSON.stringify(layout)} is treated as Grid`, () => {
    const out = render({ media_grid__layout: layout });

    assert.doesNotMatch(out, /data-media-grid-layout|View full size/);
    assert.match(out, /Open this image in a modal/);
    assert.equal(buttons(out).length, ALTS.length);
  });
});
