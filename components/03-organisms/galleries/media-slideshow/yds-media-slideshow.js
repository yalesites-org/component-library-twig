import createGalleryViewer from '../gallery-viewer/gallery-viewer.mjs';
import setUpCaptions from '../gallery-viewer/viewer-captions.mjs';

/**
 * Gallery Slideshow behavior (YaleSites-Internal#2260).
 *
 * Moves one large image at a time with the buttons, the arrow keys and
 * swipes, stops at both ends (it never wraps), and hosts the Gallery's
 * full-screen viewer (../gallery-viewer). Image indexes are 1-BASED.
 *
 * The slide itself is CSS: the behavior sets which image is current (the
 * state attributes and `--media-slideshow-current`) and the stylesheet moves
 * the slides over 250ms, or not at all under reduced motion.
 */

const SLIDE = '[data-media-slideshow-slide]';
const SLIDE_STATE = 'data-media-slideshow-state';
const OPEN_BUTTON = '.media-slideshow__open';
const SWIPE_THRESHOLD = 40;

Drupal.behaviors.mediaSlideshow = {
  attach(context) {
    const slideshows = once(
      'media-slideshow',
      '.media-slideshow[data-media-grid-modal-state]',
      context,
    );

    slideshows.forEach((root) => {
      const slides = [...root.querySelectorAll(SLIDE)];
      const total = slides.length;
      const previousButton = root.querySelector(
        '.media-slideshow__control--previous',
      );
      const nextButton = root.querySelector('.media-slideshow__control--next');
      const viewport = root.querySelector('.media-slideshow__viewport');
      const track = root.querySelector('.media-slideshow__slides');
      const modal = root.querySelector('.media-grid__modal');
      const slideAt = (index) => slides[index - 1];
      const openerAt = (index) => slideAt(index)?.querySelector(OPEN_BUTTON);
      let current = 1;

      const setDisabled = (button, disabled) => {
        if (disabled) {
          button.setAttribute('aria-disabled', 'true');
        } else {
          button.removeAttribute('aria-disabled');
        }
      };

      const show = (target) => {
        slides.forEach((slide, position) => {
          const isTarget = position + 1 === target;

          slide.setAttribute(SLIDE_STATE, isTarget ? 'active' : 'inactive');

          if (isTarget) {
            slide.removeAttribute('aria-hidden');
          } else {
            slide.setAttribute('aria-hidden', 'true');
          }
        });
        current = target;
        track.style.setProperty('--media-slideshow-current', target);
        setDisabled(previousButton, current <= 1);
        setDisabled(nextButton, current >= total);
      };

      /**
       * goTo
       * @description Shows image `index`, clamped to the first and last.
       * Focus follows the slide only when it was on the image.
       * @param {number} index the 1-based index to show.
       */
      const goTo = (index) => {
        const target = Math.min(Math.max(index, 1), total);
        const focusWasOnImage =
          root.ownerDocument.activeElement === openerAt(current);

        if (target === current) {
          return;
        }

        show(target);

        if (focusWasOnImage) {
          openerAt(current)?.focus();
        }
      };

      // Start from the markup's shown image, brought into range, so the
      // buttons and slides agree whatever the server rendered.
      show(
        Math.min(
          Math.max(
            slides.findIndex(
              (slide) => slide.getAttribute(SLIDE_STATE) === 'active',
            ) + 1 || 1,
            1,
          ),
          total,
        ),
      );

      // The viewer's long captions collapse behind the + toggle, as they do
      // when the Grid opens it.
      const { expandCaption, measureCollapsed } = setUpCaptions(root);

      const viewer = createGalleryViewer({
        root,
        itemCount: total,
        afterActivate: measureCollapsed,
        onHashTarget: expandCaption,
        // A slide with no image has no button, so closing the viewer lands on
        // the slide itself rather than dropping focus to the page.
        openerFor: (index) => {
          const slide = slideAt(index);

          if (slide && !openerAt(index)) {
            slide.setAttribute('tabindex', '-1');
          }

          return openerAt(index) || slide;
        },
      });

      // The viewer can change image (its own buttons, keys, a hash link). Keep
      // the slideshow on the same image, so closing it lands on that image.
      viewer.on('change', ({ index }) => goTo(index));

      previousButton.addEventListener('click', () => goTo(current - 1));
      nextButton.addEventListener('click', () => goTo(current + 1));

      slides.forEach((slide, position) => {
        slide.querySelector(OPEN_BUTTON)?.addEventListener('click', () => {
          viewer.open(position + 1);
        });
      });

      // The viewer's own controls.
      modal
        .querySelector('.media-grid-modal__control--close')
        ?.addEventListener('click', viewer.close);
      modal
        .querySelector('.media-grid-modal__control--previous')
        ?.addEventListener('click', viewer.previous);
      modal
        .querySelector('.media-grid-modal__control--next')
        ?.addEventListener('click', viewer.next);
      modal
        .querySelectorAll(
          '.media-grid-modal__pager-item:not(.media-grid-modal__pager-item--total)',
        )
        .forEach((pagerItem, position) => {
          pagerItem.addEventListener('click', () => viewer.show(position + 1));
        });

      root.addEventListener('keydown', (e) => {
        if (e.defaultPrevented) {
          return;
        }

        const isLeft = e.key === 'ArrowLeft' || e.key === 'Left';
        const isRight = e.key === 'ArrowRight' || e.key === 'Right';
        const isEscape = e.key === 'Escape' || e.key === 'Esc';

        if (viewer.isOpen()) {
          if (isEscape) viewer.close();
          else if (isLeft) viewer.previous();
          else if (isRight) viewer.next();
          else return;
        } else if (isLeft) {
          goTo(current - 1);
        } else if (isRight) {
          goTo(current + 1);
        } else {
          return;
        }

        e.preventDefault();
      });

      let swipeStartX;
      let swipeStartY;

      viewport.addEventListener('touchstart', (e) => {
        swipeStartX = e.changedTouches[0].screenX;
        swipeStartY = e.changedTouches[0].screenY;
      });
      viewport.addEventListener('touchend', (e) => {
        const distance = e.changedTouches[0].screenX - swipeStartX;
        const drift = e.changedTouches[0].screenY - swipeStartY;

        // Not a swipe: too short, mostly vertical (a page scroll), or another
        // finger is still down (a pinch).
        if (
          Math.abs(distance) < SWIPE_THRESHOLD ||
          Math.abs(drift) > Math.abs(distance) ||
          e.touches.length > 0
        ) {
          return;
        }

        goTo(distance < 0 ? current + 1 : current - 1);
      });

      viewer.openFromHash(window.location.hash, context);

      // A hash link can also arrive after load; the same page-level listener
      // pattern as the Media Grid keeps one handler however many slideshows
      // are attached.
      const rootElement = root;

      rootElement.ysOpenFromHash = viewer.openFromHash;

      const html = document.documentElement;

      if (!html.hasAttribute('data-media-slideshow-hash-bound')) {
        html.setAttribute('data-media-slideshow-hash-bound', 'true');
        window.addEventListener('hashchange', () => {
          const { hash } = window.location;
          const target = document.getElementById(hash.replace(/^#/, ''));
          const owner = target && target.closest('.media-slideshow');

          if (owner && owner.ysOpenFromHash) {
            owner.ysOpenFromHash(hash, document);
          }
        });
      }
    });
  },
};
