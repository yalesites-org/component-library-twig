/**
 * Guards the Gallery Slideshow behavior (YaleSites-Internal#2260).
 *
 * Run with the Node test runner:
 *   node --test components/03-organisms/galleries/media-slideshow/media-slideshow-behavior.test.mjs
 *
 * The real template is rendered, loaded into jsdom, and the real behavior
 * (with its viewer import inlined as the build does) runs against it. Image
 * indexes are 1-based. Each test below fails if the behavior it names breaks.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { JSDOM } from 'jsdom';
import Twig from 'twig';
import { setupTwig, namespaces } from '../../../_storybook/setup-twig.mjs';
import { installOnce } from '../../../_storybook/drupal-once.mjs';
import inlineLocalModules from '../../../_storybook/inline-local-modules.mjs';

setupTwig(Twig);

const dir = path.dirname(fileURLToPath(import.meta.url));
const source = inlineLocalModules(path.join(dir, 'yds-media-slideshow.js'));
const scss = readFileSync(path.join(dir, '_yds-media-slideshow.scss'), 'utf8');

const TOTAL = 8;

const html = (current = 1) =>
  Twig.twig({
    data:
      `{% include "@organisms/galleries/media-slideshow/yds-media-slideshow.twig" with {` +
      `media_slideshow__heading: 'Field trip', media_slideshow__current: ${current}, ` +
      `media_grid__items: [${Array.from(
        { length: TOTAL },
        (_, i) =>
          `{ image__src: 'img-${i + 1}.jpg', image__alt: 'Image ${
            i + 1
          }', media_grid__modal__heading: 'Heading ${
            i + 1
          }', media_grid__modal__text: '<p>Caption ${i + 1}</p>' }`,
      ).join(',')}]} %}`,
    namespaces,
    async: false,
  }).render({});

/** Renders the slideshow into jsdom and attaches the behavior. */
const setup = ({
  current = 1,
  hash = '',
  reducedMotion = false,
  prepare = () => {},
} = {}) => {
  const dom = new JSDOM(`<body>${html(current)}</body>`, {
    url: `https://example.test/${hash}`,
    runScripts: 'outside-only',
    pretendToBeVisual: true,
  });
  const { window } = dom;
  const scrolls = [];

  window.matchMedia = (query) => ({
    matches: reducedMotion && /reduce/.test(query),
  });
  window.HTMLElement.prototype.scrollIntoView = (options) =>
    scrolls.push(options);
  prepare(window.document);
  window.Drupal = { behaviors: {} };
  installOnce(dom.getInternalVMContext());
  window.eval(source);
  window.Drupal.behaviors.mediaSlideshow.attach(window.document);

  const { document } = window;
  const root = document.querySelector('.media-slideshow');
  const active = () =>
    [...root.querySelectorAll('[data-media-slideshow-state="active"]')].map(
      (slide) => slide.getAttribute('data-media-slideshow-slide'),
    );
  const slide = (n) =>
    root.querySelector(`[data-media-slideshow-slide="${n}"]`);
  const opener = (n) => slide(n).querySelector('.media-slideshow__open');
  const previous = () =>
    root.querySelector('.media-slideshow__control--previous');
  const next = () => root.querySelector('.media-slideshow__control--next');
  const visibleCount = () =>
    slide(active()[0]).querySelector('.media-slideshow__count').textContent;
  const key = (name, target = root) =>
    target.dispatchEvent(
      new window.KeyboardEvent('keydown', {
        key: name,
        bubbles: true,
        cancelable: true,
      }),
    );
  const touch = (from, to, { fromY = 0, toY = 0, fingers = 0 } = {}) => {
    const viewport = root.querySelector('.media-slideshow__viewport');
    const fire = (type, x, y, touches) => {
      const event = new window.Event(type, { bubbles: true });
      event.changedTouches = [{ screenX: x, screenY: y }];
      event.touches = Array.from({ length: touches });
      viewport.dispatchEvent(event);
    };

    fire('touchstart', from, fromY, 1);
    fire('touchend', to, toY, fingers);
  };
  const viewerOpen = () =>
    root.getAttribute('data-media-grid-modal-state') === 'active';
  const viewerImage = () =>
    [
      ...new Set(
        [...root.querySelectorAll('[data-media-grid-modal-item-active]')].map(
          (el) => el.getAttribute('data-media-grid-modal-item'),
        ),
      ),
    ].join(',');

  return {
    window,
    document,
    root,
    scrolls,
    active,
    slide,
    opener,
    previous,
    next,
    visibleCount,
    key,
    touch,
    viewerOpen,
    viewerImage,
  };
};

test('Next and Previous change the image and the visible count', () => {
  const { active, next, previous, visibleCount } = setup({ current: 3 });

  next().click();
  assert.deepEqual(active(), ['4']);
  assert.match(visibleCount(), /4 of 8/);

  previous().click();
  previous().click();
  assert.deepEqual(active(), ['2']);
  assert.match(visibleCount(), /2 of 8/);
});

test('only the shown slide is exposed to assistive tech', () => {
  const { next, slide } = setup();

  next().click();

  assert.equal(slide(1).getAttribute('aria-hidden'), 'true');
  assert.equal(slide(2).hasAttribute('aria-hidden'), false);
});

test('Left and Right arrow keys move the image', () => {
  const { active, key } = setup({ current: 3 });

  key('ArrowRight');
  assert.deepEqual(active(), ['4']);

  key('ArrowLeft');
  key('ArrowLeft');
  assert.deepEqual(active(), ['2']);
});

test('a swipe moves the image and a tiny movement does not', () => {
  const { active, touch } = setup({ current: 3 });

  touch(300, 100);
  assert.deepEqual(active(), ['4'], 'swipe left shows the next image');

  touch(100, 300);
  touch(100, 300);
  assert.deepEqual(active(), ['2'], 'swipe right shows the previous image');

  touch(100, 95);
  assert.deepEqual(active(), ['2'], 'a tap-sized movement changes nothing');
});

test('the count announces "Image 3 of 8" with a hidden "Image" first', () => {
  const { slide } = setup({ current: 3 });
  const count = slide(3).querySelector('.media-slideshow__count');

  assert.equal(
    count.querySelector('.visually-hidden').textContent.trim(),
    'Image',
  );
  assert.equal(count.textContent.replace(/\s+/g, ' ').trim(), 'Image 3 of 8');
  assert.ok(
    count.closest('[aria-live="polite"]'),
    'the count sits inside the polite live region',
  );
});

test('the first image stops at the start and the last stops at the end', () => {
  const first = setup({ current: 1 });

  first.previous().click();
  first.key('ArrowLeft');
  first.touch(100, 300);
  assert.deepEqual(first.active(), ['1'], 'no wrap from first to last');
  assert.equal(first.previous().getAttribute('aria-disabled'), 'true');
  assert.equal(first.next().hasAttribute('aria-disabled'), false);

  const last = setup({ current: TOTAL });

  last.next().click();
  last.key('ArrowRight');
  last.touch(300, 100);
  assert.deepEqual(
    last.active(),
    [String(TOTAL)],
    'no wrap from last to first',
  );
  assert.equal(last.next().getAttribute('aria-disabled'), 'true');
  assert.equal(last.previous().hasAttribute('aria-disabled'), false);
});

test('the end buttons update their disabled state as the image changes', () => {
  const { next, previous } = setup({ current: TOTAL - 1 });

  next().click();
  assert.equal(next().getAttribute('aria-disabled'), 'true');
  assert.equal(previous().hasAttribute('aria-disabled'), false);

  previous().click();
  assert.equal(next().hasAttribute('aria-disabled'), false);

  const start = setup({ current: 2 });

  start.previous().click();
  assert.equal(start.previous().getAttribute('aria-disabled'), 'true');
});

test('selecting the image opens the viewer on the same image', () => {
  const { opener, viewerOpen, viewerImage } = setup({ current: 5 });

  opener(5).click();

  assert.equal(viewerOpen(), true);
  assert.equal(viewerImage(), '5');
});

test('closing the viewer shows the image stopped on and returns focus to it', () => {
  const { root, opener, active, viewerOpen, document } = setup({ current: 2 });

  opener(2).click();
  root.querySelector('.media-grid-modal__control--next').click();
  root.querySelector('.media-grid-modal__control--next').click();
  root.querySelector('.media-grid-modal__control--close').click();

  assert.equal(viewerOpen(), false);
  assert.deepEqual(active(), ['4'], 'the slideshow shows the viewer image');
  assert.equal(document.activeElement, opener(4));
});

test('Escape closes the viewer and arrow keys move inside it', () => {
  const { root, opener, key, viewerOpen, viewerImage } = setup({ current: 2 });

  opener(2).click();
  key('ArrowRight', root.querySelector('.media-grid__modal'));
  assert.equal(viewerImage(), '3');

  key('Escape', root.querySelector('.media-grid__modal'));
  assert.equal(viewerOpen(), false);
});

test('a hash link opens the viewer, then closing shows and focuses that image', () => {
  const dom = setup({ current: 1 });
  const heading = dom.root.querySelector('.media-grid-modal__heading');

  assert.ok(heading, 'the viewer carries caption headings');

  const hashed = setup({ current: 1, hash: '' });
  const target = hashed.root.querySelectorAll('.media-grid-modal__heading')[5];
  const id = 'caption-6';

  target.setAttribute('id', id);
  target.setAttribute('tabindex', '-1');
  hashed.window.Drupal.behaviors.mediaSlideshow.attach(hashed.document);
  hashed.root.ysOpenFromHash(`#${id}`, hashed.document);

  assert.equal(hashed.viewerOpen(), true);
  assert.equal(hashed.viewerImage(), '6');

  hashed.root.querySelector('.media-grid-modal__control--close').click();

  assert.deepEqual(hashed.active(), ['6']);
  assert.equal(hashed.document.activeElement, hashed.opener(6));
});

test('focus follows the slide when it was on the image', () => {
  const { opener, next, key, document } = setup({ current: 2 });

  opener(2).focus();
  key('ArrowRight', opener(2));
  assert.equal(document.activeElement, opener(3));

  next().focus();
  next().click();
  assert.equal(
    document.activeElement,
    next(),
    'focus on a button stays on the button',
  );
});

test('attaching twice binds each control once', () => {
  const { window, document, next, active } = setup({ current: 1 });

  window.Drupal.behaviors.mediaSlideshow.attach(document);
  next().click();

  assert.deepEqual(active(), ['2']);
});

test('slide changes are instant: nothing animates under reduced motion', () => {
  assert.match(
    scss,
    /@media \(prefers-reduced-motion: reduce\)\s*{[^}]*\.media-slideshow__slide[^}]*transition: none/s,
  );

  const { next, active, scrolls } = setup({ reducedMotion: true });

  next().click();
  assert.deepEqual(active(), ['2'], 'the change lands synchronously');
  assert.equal(scrolls.length, 0, 'the behavior never scrolls to animate');
});

test('a hash in the address on load opens the viewer on that image', () => {
  const { viewerOpen, viewerImage, active, root, opener, document } = setup({
    hash: '#caption-6',
    prepare: (doc) => {
      const heading = doc.querySelectorAll('.media-grid-modal__heading')[5];

      heading.setAttribute('id', 'caption-6');
      heading.setAttribute('tabindex', '-1');
    },
  });

  assert.equal(viewerOpen(), true);
  assert.equal(viewerImage(), '6');

  root.querySelector('.media-grid-modal__control--close').click();

  assert.deepEqual(active(), ['6']);
  assert.equal(document.activeElement, opener(6));
});

test('a mostly vertical drag or a multi-finger touch is not a swipe', () => {
  const { active, touch } = setup({ current: 3 });

  touch(100, 160, { fromY: 0, toY: 400 });
  assert.deepEqual(active(), ['3'], 'a vertical scroll that drifts sideways');

  touch(300, 100, { fingers: 1 });
  assert.deepEqual(active(), ['3'], 'a finger is still down (pinch)');
});

test('an out-of-range starting image falls back to the first, buttons in step', () => {
  const { active, previous, next, visibleCount } = setup({ current: 12 });

  assert.deepEqual(active(), ['1']);
  assert.match(visibleCount(), /1 of 8/);
  assert.equal(previous().getAttribute('aria-disabled'), 'true');
  assert.equal(next().hasAttribute('aria-disabled'), false);
});

test('closing the viewer on an image-less slide still lands focus on that slide', () => {
  const { root, opener, slide, document } = setup({
    current: 1,
    prepare: (doc) => {
      doc
        .querySelector(
          '[data-media-slideshow-slide="2"] .media-slideshow__open',
        )
        .remove();
    },
  });

  opener(1).click();
  root.querySelector('.media-grid-modal__control--next').click();
  root.querySelector('.media-grid-modal__control--close').click();

  assert.equal(document.activeElement, slide(2));
});

test('a slide change moves the track: the current image is set for the CSS', () => {
  const { root, next, previous } = setup({ current: 3 });
  const track = root.querySelector('.media-slideshow__slides');

  assert.equal(track.style.getPropertyValue('--media-slideshow-current'), '3');
  next().click();
  assert.equal(track.style.getPropertyValue('--media-slideshow-current'), '4');
  previous().click();
  previous().click();
  assert.equal(track.style.getPropertyValue('--media-slideshow-current'), '2');
});

test('slides slide over 250ms, hide after sliding out, and are instant under reduced motion', () => {
  assert.match(
    scss,
    /\.media-slideshow__slide\s*{[^}]*transform: translateX\([^}]*transition: transform 250ms/s,
  );
  assert.match(
    scss,
    /state='inactive'\]\s*{[^}]*visibility: hidden;[^}]*transition: transform 250ms ease, visibility 0s linear 250ms/s,
  );
  assert.match(
    scss,
    /@media \(prefers-reduced-motion: reduce\)\s*{[^}]*\.media-slideshow__slide\[data-media-slideshow-state\][^}]*transition: none/s,
    'the inactive-state rule is more specific, so it needs its own reset',
  );
});

test('the image area allows vertical scrolling while swiping sideways', () => {
  assert.match(scss, /\.media-slideshow__frame\s*{[^}]*touch-action: pan-y/s);
});

test('the image button focus ring is drawn above the image', () => {
  assert.match(
    scss,
    /\.media-slideshow__open\s*{[^}]*position: relative[^]*&:focus-visible\s*{[^}]*&::after\s*{[^}]*position: absolute;[^}]*inset: 0;[^}]*box-shadow: inset/s,
  );
  assert.doesNotMatch(
    scss,
    /\.media-slideshow__open\s*{[^}]*&:focus-visible\s*{[^}]*\n\s{4}box-shadow/s,
    'no ring on the button itself, where the image would cover it',
  );
});

test('the viewer opened from the slideshow collapses its captions like the Grid', () => {
  const { root, opener, document } = setup({
    prepare: (doc) => {
      const text = doc.querySelector('.media-grid-modal__text p');

      text.textContent = 'Long. '.repeat(40);
    },
  });
  const content = root.querySelector('.media-grid-modal__content');
  const toggle = content.querySelector('.media-grid-modal__toggle-caption');

  opener(1).click();

  assert.equal(content.getAttribute('is-expanded'), 'false');
  assert.equal(toggle.getAttribute('aria-expanded'), 'false');
  assert.equal(toggle.style.display, 'inline', 'the + toggle is shown');

  toggle.click();
  assert.equal(content.getAttribute('is-expanded'), 'true');
  assert.ok(document.body);
});
