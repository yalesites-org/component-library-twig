import { idFromHash, nextIndex, previousIndex } from './viewer-index.mjs';
import trapFocus from './viewer-focus.mjs';

/**
 * The gallery's full-screen viewer, independent of what opens it.
 *
 * The viewer owns the open/closed state of one modal and which image it
 * shows. It binds to no click, key or touch event: whatever hosts it (the
 * interactive Media Grid today, the Slideshow next) wires those to `open`,
 * `close`, `next`, `previous` and `show`.
 *
 * Image indexes are 1-BASED throughout (see viewer-index.mjs). `index` is
 * `undefined` until the first image is shown.
 *
 * Other components learn what the viewer is doing through `on`:
 *   'open'   the viewer opened; `{ index }` is the image it opened on.
 *   'change' a different image is showing; `{ index }`.
 *   'close'  the viewer closed; `{ index }` is the image it stopped on.
 */

const MODAL = '.media-grid__modal';
const MODAL_ITEM = '[data-media-grid-modal-item]';
const PAGER_ITEM =
  '.media-grid-modal__pager-item:not(.media-grid-modal__pager-item--total)';
const CAPTION = '.media-grid-modal__content';
const STATE_ATTRIBUTE = 'data-media-grid-modal-state';
const ACTIVE_ITEM_ATTRIBUTE = 'data-media-grid-modal-item-active';
const ARIA_CURRENT = 'aria-current';

/** The element that opened image `index`, which gets focus back on close. */
const defaultOpenerFor = (root, index) =>
  root
    .querySelector(`[data-media-grid-item="${index}"]`)
    ?.querySelector('button');

/**
 * @param {object} options
 * @param {Element} options.root the element holding the modal and its items;
 *   it carries the open/closed state attribute.
 * @param {number} options.itemCount how many images the viewer cycles through.
 * @param {Function} [options.openerFor] `(index) => Element` to focus on
 *   close. Defaults to the Media Grid item's button.
 * @param {Function} [options.afterActivate] runs once the modal is displayed
 *   and before focus moves into it, which is the first moment layout can be
 *   measured (`display: none` reads 0 before that).
 * @param {Function} [options.onHashTarget] `(caption, target)` runs after a
 *   hash link has selected its image and before focus lands on the target.
 * @returns {object} the viewer.
 */
const createGalleryViewer = ({
  root,
  itemCount,
  openerFor = (index) => defaultOpenerFor(root, index),
  afterActivate = () => {},
  onHashTarget = () => {},
}) => {
  const modal = root.querySelector(MODAL);
  const pagerItems = root.querySelectorAll(PAGER_ITEM);
  const listeners = { open: [], change: [], close: [] };
  let activeIndex;

  const emit = (type) =>
    listeners[type].forEach((listener) => listener({ index: activeIndex }));

  const isOpen = () => root.getAttribute(STATE_ATTRIBUTE) === 'active';

  const indicateActivePager = (index) => {
    pagerItems.forEach((pagerItem, itemIndex) => {
      pagerItem.removeAttribute(ARIA_CURRENT);

      if (index - 1 === itemIndex) {
        pagerItem.setAttribute(ARIA_CURRENT, true);
      }
    });
  };

  /**
   * show
   * @description Makes the image at `index` the visible one.
   * @param {number} index the 1-based index of the image to show.
   */
  const show = (index) => {
    activeIndex = index;

    root.querySelectorAll(MODAL_ITEM).forEach((modalItem) => {
      modalItem.removeAttribute(ACTIVE_ITEM_ATTRIBUTE);
    });
    root
      .querySelectorAll(`[data-media-grid-modal-item="${index}"]`)
      .forEach((activeItem) => {
        activeItem.setAttribute(ACTIVE_ITEM_ATTRIBUTE, true);
      });

    indicateActivePager(activeIndex);
    emit('change');
  };

  const activate = () => {
    root.setAttribute(STATE_ATTRIBUTE, 'active');
    afterActivate();
    trapFocus(modal);
    root.ownerDocument.body.setAttribute('data-modal-active', 'true');
  };

  /**
   * open
   * @description Opens the viewer on the image at `index`.
   * @param {number} index the 1-based index of the image to open on.
   */
  const open = (index) => {
    activate();
    show(index);
    emit('open');
  };

  /**
   * close
   * @description Closes the viewer and returns focus to the image's opener.
   * Does nothing when the viewer is not open.
   */
  const close = () => {
    if (!isOpen()) {
      return;
    }

    root.setAttribute(STATE_ATTRIBUTE, 'inactive');
    openerFor(activeIndex)?.focus();
    root.ownerDocument.body.removeAttribute('data-modal-active');
    emit('close');
  };

  /** Shows the next image, wrapping to the first. No-op when closed. */
  const next = () => {
    if (isOpen()) {
      show(nextIndex(activeIndex, itemCount));
    }
  };

  /** Shows the previous image, wrapping to the last. No-op when closed. */
  const previous = () => {
    if (isOpen()) {
      show(previousIndex(activeIndex, itemCount));
    }
  };

  /**
   * openFromHash
   * @description Opens the image a URL fragment points at.
   *
   * Each caption heading carries a stable id derived from its paragraph, so a
   * link can name one image - notably a Beacon citation pointing at the
   * caption an answer came from. The caption sits behind the modal, so
   * landing the visitor on it takes the steps a visitor would otherwise take
   * by hand. A hash that arrives while the viewer is already open only swaps
   * the image: the focus trap and the opener to return to are already set.
   *
   * @param {string} hash the URL fragment, including its leading '#'.
   * @param {Node} scope the DOM the caller is responsible for; a target
   *   outside it is ignored.
   */
  const openFromHash = (hash, scope) => {
    const id = idFromHash(hash);

    if (!id) return;

    const target = root.ownerDocument.getElementById(id);

    if (!target || !root.contains(target) || !scope.contains(target)) {
      return;
    }

    const caption = target.closest(CAPTION);

    if (!caption) return;

    const index = Number(caption.getAttribute('data-media-grid-modal-item'));

    if (!index) return;

    root.scrollIntoView({
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches
        ? 'auto'
        : 'smooth',
      block: 'start',
    });

    if (isOpen()) {
      show(index);
    } else {
      open(index);
    }

    onHashTarget(caption, target);

    // Land focus on the heading the fragment names, which carries
    // tabindex="-1" for it. Opening the viewer already moves focus inside via
    // trapFocus, but a hash arriving while it is *already* open only swaps the
    // visible image - which hides whatever was focused and drops focus to the
    // document. Focusing the heading covers both paths and puts the visitor
    // on the cited caption.
    target.focus({ preventScroll: true });
  };

  const on = (type, listener) => {
    listeners[type].push(listener);

    return () => {
      listeners[type] = listeners[type].filter((l) => l !== listener);
    };
  };

  return {
    open,
    close,
    show,
    next,
    previous,
    openFromHash,
    on,
    isOpen,
    /** The 1-based index showing, or `undefined` before the first image. */
    get index() {
      return activeIndex;
    },
  };
};

export default createGalleryViewer;
