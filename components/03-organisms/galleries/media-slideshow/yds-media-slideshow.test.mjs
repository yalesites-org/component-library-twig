/**
 * Pins the Gallery Slideshow markup (YaleSites-Internal#2259).
 *
 * Run with the Node test runner:
 *   node --test components/03-organisms/galleries/media-slideshow/yds-media-slideshow.test.mjs
 *
 * This slice is static markup, so the roles, labels and counts are the
 * contract the behavior slice and the accessibility review build on. They are
 * hand-written (no carousel library), and nothing in a Storybook build fails
 * when one goes missing.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import Twig from 'twig';
import { setupTwig, namespaces } from '../../../_storybook/setup-twig.mjs';

setupTwig(Twig);

const TEMPLATE =
  '@organisms/galleries/media-slideshow/yds-media-slideshow.twig';

const item = (n, extra = '') =>
  `{ image__src: 'img-${n}.jpg', image__srcset: 'img-${n}-s.jpg 320w, img-${n}.jpg 960w', image__alt: 'Image ${n}', image__width: 960, image__height: 640, media_grid__modal__heading: 'Heading ${n}', media_grid__modal__text: '<p>Caption ${n}</p>'${extra} }`;

const render = (current, total = 8, extra = '') =>
  Twig.twig({
    data:
      `{% include "${TEMPLATE}" with {` +
      `media_slideshow__heading: 'Field trip',${
        current ? `media_slideshow__current: ${current},` : ''
      }media_grid__items: [${Array.from({ length: total }, (_, i) =>
        item(i + 1, extra),
      ).join(',')}]` +
      `} %}`,
    namespaces,
    async: false,
  }).render({});

test('the region is a named carousel', () => {
  const out = render(3);
  assert.match(out, /aria-roledescription="carousel"/);
  assert.match(out, /aria-label="Field trip"/);
});

test('a plain-text label names the region in place of the heading', () => {
  // Drupal passes the heading as a render array, so it names the region with
  // the gallery title as plain text.
  const out = Twig.twig({
    data: `{% include "${TEMPLATE}" with {media_slideshow__heading: {'#type': 'processed_text', '#text': 'Field trip'}, media_slideshow__label: 'Field trip', media_grid__items: []} %}`,
    namespaces,
    async: false,
  }).render({});
  assert.match(out, /<section[^>]*aria-label="Field trip"/);
});

test('every slide is a labeled group with its position', () => {
  const out = render(3);
  assert.equal(out.match(/aria-roledescription="slide"/g).length, 8);
  assert.match(out, /role="group"[^>]*aria-label="1 of 8"/);
  assert.match(out, /role="group"[^>]*aria-label="8 of 8"/);
});

test('the position is visible text', () => {
  assert.match(
    render(3),
    /<p[^>]*media-slideshow__count[^>]*>\s*<span class="visually-hidden">Image <\/span>3 of 8\s*<\/p>/,
  );
});

test('each slide carries its own count in the row with its text', () => {
  const out = render(3);
  assert.equal(out.match(/media-slideshow__count/g).length, 8);
  const slide = out
    .split('data-media-slideshow-slide="3"')[1]
    .split('data-media-slideshow-slide="4"')[0];
  // Count first, then heading, then caption: the order the row stacks in
  // under 600px, and the row that puts the count on the right above it.
  assert.match(
    slide,
    /<\/div>\s*<figcaption[^>]*media-slideshow__text[^>]*>\s*<p[^>]*media-slideshow__count[^>]*>\s*<span class="visually-hidden">Image <\/span>3 of 8\s*<\/p>[\s\S]*Heading 3[\s\S]*Caption 3/,
  );
});

test('a slide with no heading or caption still shows its count', () => {
  const out = Twig.twig({
    data: `{% include "${TEMPLATE}" with {media_grid__items: [{ image__src: 'a.jpg', image__alt: 'A' }]} %}`,
    namespaces,
    async: false,
  }).render({});
  assert.match(
    out,
    /media-slideshow__count[^>]*>\s*<span class="visually-hidden">Image <\/span>1 of 1\s*</,
  );
  assert.doesNotMatch(out, /media-slideshow__caption/);
});

test('the controls are named Previous image and Next image', () => {
  const out = render(3);
  assert.match(out, /<button[^>]*aria-label="Previous image"/);
  assert.match(out, /<button[^>]*aria-label="Next image"/);
});

test('a control dims at its end but stays focusable', () => {
  const first = render(1);
  assert.match(first, /aria-label="Previous image" aria-disabled="true"/);
  assert.doesNotMatch(first, /aria-label="Next image" aria-disabled/);
  const last = render(8);
  assert.match(last, /aria-label="Next image" aria-disabled="true"/);
  assert.doesNotMatch(last, /<button[^>]*\sdisabled/);
});

test('every image and caption stays in the markup', () => {
  const out = render(3);
  for (let n = 1; n <= 8; n += 1) {
    assert.ok(out.includes(`img-${n}.jpg`), `image ${n}`);
    assert.ok(out.includes(`Caption ${n}`), `caption ${n}`);
  }
});

test('only off-slide images load lazily, and space is reserved', () => {
  const out = render(3);
  assert.equal(out.match(/loading="lazy"/g).length, 7);
  assert.equal(out.match(/width="960"/g).length, 8);
  assert.equal(out.match(/height="640"/g).length, 8);
  assert.match(out, /<img(?![^>]*loading="lazy")[^>]*alt="Image 3"/);
});

test('captions sit after the image frame, not inside it', () => {
  const out = render(3, 1);
  assert.match(out, /<\/div>\s*<figcaption/);
});

test('the focal point crops each image', () => {
  assert.match(
    render(1, 1, ', image__focal_x: 20, image__focal_y: 70'),
    /object-position: 20% 70%/,
  );
  assert.match(render(1, 1), /object-position: 50% 50%/);
});

test('there is no autoplay', () => {
  const out = render(3);
  assert.doesNotMatch(out, /autoplay|data-autoplay/i);
});
