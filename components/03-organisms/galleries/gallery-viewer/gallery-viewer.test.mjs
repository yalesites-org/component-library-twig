/**
 * Guards the gallery's full-screen viewer, which the interactive Media Grid
 * hosts today and the Slideshow will host next.
 *
 * Run with the Node test runner:
 *   node --test components/03-organisms/galleries/gallery-viewer/gallery-viewer.test.mjs
 *
 * The viewer is driven through its public methods against a jsdom fixture shaped
 * like the Media Grid's markup: three images, each with an opener button in the
 * grid, a modal item with a captioned heading, and a pager entry. Image indexes
 * are 1-based.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import createGalleryViewer from './gallery-viewer.mjs';
import { nextIndex, previousIndex, idFromHash } from './viewer-index.mjs';

const COUNT = 3;

const fixtureHtml = () => {
  const range = [1, 2, 3];

  return `<div id="outside"><h3 id="elsewhere" tabindex="-1">Not in the grid</h3></div>
  <div class="media-grid" id="grid" data-media-grid-modal-state="inactive">
    ${range
      .map(
        (n) =>
          `<div data-media-grid-item="${n}"><button id="opener-${n}">Open ${n}</button></div>`,
      )
      .join('')}
    <div class="media-grid__modal">
      <button class="media-grid-modal__control--close">Close</button>
      <button class="media-grid-modal__control--previous">Previous</button>
      <button class="media-grid-modal__control--next">Next</button>
      ${range
        .map(
          (n) => `<div data-media-grid-modal-item="${n}"
              class="media-grid-modal__content">
            <h3 id="heading-${n}" tabindex="-1">Image ${n}</h3>
          </div>`,
        )
        .join('')}
      <ul>
        ${range
          .map((n) => `<li class="media-grid-modal__pager-item">${n}</li>`)
          .join('')}
        <li class="media-grid-modal__pager-item media-grid-modal__pager-item--total">of 3</li>
      </ul>
    </div>
  </div>`;
};

/** A fresh document and viewer, with the browser APIs jsdom lacks stubbed. */
const setup = (options = {}) => {
  const dom = new JSDOM(`<body>${fixtureHtml()}</body>`, {
    pretendToBeVisual: true,
  });
  const { window } = dom;

  window.matchMedia = () => ({ matches: false });
  window.HTMLElement.prototype.scrollIntoView = function scrollIntoView() {
    window.scrolledTo = this;
  };
  globalThis.window = window;
  globalThis.document = window.document;

  const root = window.document.getElementById('grid');
  const viewer = createGalleryViewer({ root, itemCount: COUNT, ...options });
  const activeItems = () =>
    [...root.querySelectorAll('[data-media-grid-modal-item-active]')].map(
      (el) => el.getAttribute('data-media-grid-modal-item'),
    );
  const currentPager = () =>
    [...root.querySelectorAll('.media-grid-modal__pager-item')]
      .filter((el) => el.hasAttribute('aria-current'))
      .map((el) => el.textContent);

  return {
    window,
    document: window.document,
    root,
    viewer,
    activeItems,
    currentPager,
  };
};

test('index helpers wrap at both ends and are 1-based', () => {
  assert.equal(nextIndex(1, COUNT), 2);
  assert.equal(nextIndex(COUNT, COUNT), 1);
  assert.equal(previousIndex(2, COUNT), 1);
  assert.equal(previousIndex(1, COUNT), COUNT);
  assert.equal(idFromHash('#heading-2'), 'heading-2');
  assert.equal(idFromHash(''), '');
});

test('opening at an image shows that image and its pager entry', () => {
  const { viewer, root, document, activeItems, currentPager } = setup();

  assert.equal(viewer.isOpen(), false);
  assert.equal(viewer.index, undefined);

  viewer.open(2);

  assert.equal(viewer.isOpen(), true);
  assert.equal(viewer.index, 2);
  assert.equal(root.getAttribute('data-media-grid-modal-state'), 'active');
  assert.equal(document.body.getAttribute('data-modal-active'), 'true');
  assert.deepEqual(activeItems(), ['2']);
  assert.deepEqual(currentPager(), ['2']);
  // Focus moves into the modal on open.
  assert.ok(
    root.querySelector('.media-grid__modal').contains(document.activeElement),
  );
});

test('next and previous wrap at the ends', () => {
  const { viewer, activeItems } = setup();

  viewer.open(COUNT);
  viewer.next();
  assert.equal(viewer.index, 1, 'next from the last image shows the first');
  assert.deepEqual(activeItems(), ['1']);

  viewer.previous();
  assert.equal(viewer.index, COUNT, 'previous from the first shows the last');
  assert.deepEqual(activeItems(), [String(COUNT)]);

  viewer.previous();
  assert.equal(viewer.index, COUNT - 1);
});

test('next and previous do nothing while the viewer is closed', () => {
  const { viewer, activeItems } = setup();

  viewer.next();
  viewer.previous();

  assert.equal(viewer.index, undefined);
  assert.deepEqual(activeItems(), []);
});

test('closing returns focus to the image that opened it', () => {
  const { viewer, root, document } = setup();

  viewer.open(1);
  viewer.next();
  viewer.next();
  viewer.close();

  assert.equal(viewer.isOpen(), false);
  assert.equal(root.getAttribute('data-media-grid-modal-state'), 'inactive');
  assert.equal(document.body.hasAttribute('data-modal-active'), false);
  // The image the visitor stopped on (3), not the one they opened on (1).
  assert.equal(document.activeElement.id, 'opener-3');
});

test('closing while already closed does nothing', () => {
  const { viewer, document } = setup();
  const closed = [];

  viewer.on('close', (event) => closed.push(event));
  viewer.close();

  assert.deepEqual(closed, []);
  assert.equal(document.activeElement, document.body);
});

test('another component can read the index and learn when the viewer closes', () => {
  const { viewer } = setup();
  const events = [];

  viewer.on('open', ({ index }) => events.push(['open', index]));
  viewer.on('change', ({ index }) => events.push(['change', index]));
  viewer.on('close', ({ index }) => events.push(['close', index]));

  viewer.open(1);
  viewer.next();
  viewer.close();

  assert.deepEqual(events, [
    ['change', 1],
    ['open', 1],
    ['change', 2],
    ['close', 2],
  ]);
  assert.equal(viewer.index, 2, 'the index is still readable after close');
});

test('a listener can be removed', () => {
  const { viewer } = setup();
  const closed = [];
  const stop = viewer.on('close', (event) => closed.push(event.index));

  viewer.open(1);
  stop();
  viewer.close();

  assert.deepEqual(closed, []);
});

test('the opener to return to can be supplied by the host', () => {
  const { viewer, document } = setup({
    openerFor: () => document.getElementById('outside'),
  });
  const outside = document.getElementById('outside');

  outside.setAttribute('tabindex', '-1');
  viewer.open(1);
  viewer.close();

  assert.equal(document.activeElement, outside);
});

test('afterActivate runs once the modal is displayed, before focus moves in', () => {
  const calls = [];
  const { viewer, root, document } = setup({
    afterActivate: () => {
      calls.push([
        root.getAttribute('data-media-grid-modal-state'),
        document.activeElement === document.body,
      ]);
    },
  });

  viewer.open(1);

  assert.deepEqual(calls, [['active', true]]);
});

test('a hash link opens the image whose caption it names', () => {
  const { viewer, document, window, activeItems } = setup();

  viewer.openFromHash('#heading-3', document);

  assert.equal(viewer.isOpen(), true);
  assert.equal(viewer.index, 3);
  assert.deepEqual(activeItems(), ['3']);
  assert.equal(document.activeElement.id, 'heading-3');
  assert.equal(window.scrolledTo.id, 'grid', 'the grid is scrolled into view');
});

test('a hash arriving while the viewer is open swaps the image only', () => {
  const { viewer, document, activeItems } = setup();
  const opened = [];

  viewer.on('open', () => opened.push('open'));
  viewer.open(1);
  viewer.openFromHash('#heading-2', document);

  assert.equal(viewer.index, 2);
  assert.deepEqual(activeItems(), ['2']);
  assert.equal(document.activeElement.id, 'heading-2');
  assert.deepEqual(opened, ['open'], 'the viewer was not opened a second time');

  viewer.close();
  assert.equal(
    document.activeElement.id,
    'opener-2',
    'focus returns to the image the hash left it on',
  );
});

test('a hash that names nothing in the viewer is ignored', () => {
  const { viewer, document } = setup();

  viewer.openFromHash('', document);
  viewer.openFromHash('#missing', document);
  viewer.openFromHash('#elsewhere', document);

  assert.equal(viewer.isOpen(), false);
  assert.equal(viewer.index, undefined);
});

test('a hash outside the caller scope is ignored', () => {
  const { viewer, document } = setup();
  const scope = document.getElementById('outside');

  viewer.openFromHash('#heading-1', scope);

  assert.equal(viewer.isOpen(), false);
});

test('onHashTarget receives the caption and the element the hash named', () => {
  const seen = [];
  const { viewer, document } = setup({
    onHashTarget: (caption, target) =>
      seen.push([
        caption.getAttribute('data-media-grid-modal-item'),
        target.id,
      ]),
  });

  viewer.openFromHash('#heading-2', document);

  assert.deepEqual(seen, [['2', 'heading-2']]);
});
