/**
 * Guards how the interactive Media Grid wires its clicks, keys, swipes and
 * hash links to the shared viewer (see ../gallery-viewer).
 *
 * Run with the Node test runner:
 *   node --test components/03-organisms/galleries/media-grid/media-grid-interactive.test.mjs
 *
 * The viewer's own rules are tested in gallery-viewer.test.mjs. This runs the
 * real behavior, with its viewer import inlined as the build does, against a
 * jsdom Grid, so a mis-wired control (next and previous swapped, a dropped
 * listener, a double bind after Layout Builder re-attaches) fails here.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { JSDOM } from 'jsdom';
import { installOnce } from '../../../_storybook/drupal-once.mjs';
import inlineLocalModules from '../../../_storybook/inline-local-modules.mjs';

const source = inlineLocalModules(
  path.join(
    path.dirname(fileURLToPath(import.meta.url)),
    'yds-media-grid-interactive.js',
  ),
);

const COUNT = 3;
const range = [1, 2, 3];
const longCaption = 'A long caption. '.repeat(12);

const gridHtml = `
  <div class="media-grid" data-media-grid-variation="interactive" id="grid"
       data-media-grid-modal-state="inactive">
    ${range
      .map(
        (n) => `<div data-media-grid-item="${n}">
          <div class="media-grid__image"><img alt=""></div>
          <button class="media-grid__maximize" id="opener-${n}">Open ${n}</button>
        </div>`,
      )
      .join('')}
    <div class="media-grid__modal">
      <button class="media-grid-modal__control media-grid-modal__control--close">Close</button>
      <button class="media-grid-modal__control media-grid-modal__control--previous">Previous</button>
      <button class="media-grid-modal__control media-grid-modal__control--next">Next</button>
      ${range
        .map(
          (
            n,
          ) => `<div data-media-grid-modal-item="${n}" class="media-grid-modal__content">
            <div class="media-grid-modal__media"></div>
            <h3 class="media-grid-modal__heading" id="heading-${n}" tabindex="-1">Image ${n}</h3>
            <p class="media-grid-modal__text">${
              n === 2 ? longCaption : 'Short.'
            }</p>
            <button class="media-grid-modal__toggle-caption">Toggle</button>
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

/** Runs the behavior against a fresh jsdom Grid; `attachTimes` re-attaches. */
const setup = ({ hash = '', attachTimes = 1 } = {}) => {
  const dom = new JSDOM(`<body>${gridHtml}</body>`, {
    url: `https://example.test/${hash}`,
    runScripts: 'outside-only',
    pretendToBeVisual: true,
  });
  const { window } = dom;

  window.matchMedia = () => ({ matches: false });
  window.HTMLElement.prototype.scrollIntoView = () => {};
  window.Drupal = { behaviors: {} };
  installOnce(dom.getInternalVMContext());
  window.eval(source);

  for (let run = 0; run < attachTimes; run += 1) {
    window.Drupal.behaviors.mediaGridInteractive.attach(window.document);
  }

  const { document } = window;
  const grid = document.getElementById('grid');
  const active = () =>
    [
      ...new Set(
        [...grid.querySelectorAll('[data-media-grid-modal-item-active]')].map(
          (el) => el.getAttribute('data-media-grid-modal-item'),
        ),
      ),
    ].join(',');
  const control = (name) =>
    grid.querySelector(`.media-grid-modal__control--${name}`);
  const key = (name, target = grid) =>
    target.dispatchEvent(
      new window.KeyboardEvent('keydown', {
        key: name,
        bubbles: true,
        cancelable: true,
      }),
    );
  const drag = (from, to) => {
    const media = grid.querySelector('.media-grid-modal__media');

    media.dispatchEvent(
      new window.MouseEvent('mousedown', { bubbles: true, clientX: from }),
    );
    media.dispatchEvent(
      new window.MouseEvent('mouseup', { bubbles: true, clientX: to }),
    );
  };

  return { window, document, grid, active, control, key, drag };
};

test('clicking an image opens the viewer on it', () => {
  const { grid, active } = setup();

  grid.querySelector('[data-media-grid-item="2"] .media-grid__image').click();

  assert.equal(grid.getAttribute('data-media-grid-modal-state'), 'active');
  assert.equal(active(), '2');
});

test('clicking the maximize button opens the viewer on its item', () => {
  const { grid, active } = setup();

  grid.querySelector('#opener-3').click();

  assert.equal(active(), '3');
});

test('first open measures each collapsed caption once', () => {
  const { grid } = setup();
  const caption = grid.querySelector('[data-media-grid-modal-item="2"]');

  assert.equal(
    caption.style.getPropertyValue('--modal-content-item-height'),
    '',
  );

  grid.querySelector('#opener-1').click();

  assert.notEqual(
    caption.style.getPropertyValue('--modal-content-item-height'),
    '',
  );
});

test('the next and previous controls move the right way and wrap', () => {
  const { grid, active, control } = setup();

  grid.querySelector('#opener-1').click();
  control('next').click();
  assert.equal(active(), '2');

  control('previous').click();
  control('previous').click();
  assert.equal(active(), String(COUNT), 'previous from 1 wraps to the last');

  control('next').click();
  assert.equal(active(), '1', 'next from the last wraps to 1');
});

test('arrow keys navigate and Escape closes with focus back on the opener', () => {
  const { grid, document, active, key } = setup();

  grid.querySelector('#opener-1').click();
  key('ArrowRight');
  assert.equal(active(), '2');
  key('ArrowLeft');
  key('ArrowLeft');
  assert.equal(active(), String(COUNT));

  key('Escape');
  assert.equal(grid.getAttribute('data-media-grid-modal-state'), 'inactive');
  assert.equal(document.activeElement.id, `opener-${COUNT}`);
});

test('the close button and the backdrop close the viewer', () => {
  const { grid, control } = setup();

  grid.querySelector('#opener-1').click();
  control('close').click();
  assert.equal(grid.getAttribute('data-media-grid-modal-state'), 'inactive');

  grid.querySelector('#opener-1').click();
  const backdrop = grid.querySelector('.media-grid__modal');

  backdrop.classList.add('media-grid-modal__inner');
  backdrop.click();
  assert.equal(grid.getAttribute('data-media-grid-modal-state'), 'inactive');
});

test('a pager entry shows its image', () => {
  const { grid, active } = setup();

  grid.querySelector('#opener-1').click();
  grid.querySelectorAll('.media-grid-modal__pager-item')[2].click();

  assert.equal(active(), '3');
});

test('dragging left shows the next image and right the previous', () => {
  const { grid, active, drag } = setup();

  grid.querySelector('#opener-2').click();
  drag(300, 100);
  assert.equal(active(), '3');
  drag(100, 300);
  assert.equal(active(), '2');
});

test('a hash in the URL at load opens that caption and expands it', () => {
  const { grid, document, active } = setup({ hash: '#heading-2' });

  assert.equal(grid.getAttribute('data-media-grid-modal-state'), 'active');
  assert.equal(active(), '2');
  assert.equal(document.activeElement.id, 'heading-2');
  assert.equal(
    grid
      .querySelector('[data-media-grid-modal-item="2"]')
      .getAttribute('is-expanded'),
    'true',
  );
});

test('a hash arriving after load opens through the grid', async () => {
  const { window, grid, active } = setup();

  window.location.hash = '#heading-3';
  await new Promise((resolve) => {
    setTimeout(resolve, 50);
  });

  assert.equal(grid.getAttribute('data-media-grid-modal-state'), 'active');
  assert.equal(active(), '3');
});

test('attaching twice binds each control once', () => {
  const { grid, active, control } = setup({ attachTimes: 2 });

  grid.querySelector('#opener-1').click();
  control('next').click();

  assert.equal(active(), '2', 'one click moves one image, not two');
});
