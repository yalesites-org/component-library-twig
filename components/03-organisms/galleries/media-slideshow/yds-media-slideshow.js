/**
 * Gallery Slideshow behavior (YaleSites-Internal#2260).
 *
 * Moves one large image at a time with the buttons, the arrow keys and
 * swipes, and stops at both ends (it never wraps). The image is plain
 * content: it does not open the Gallery's full-screen viewer. Image indexes
 * are 1-BASED.
 *
 * The slide itself is CSS: the behavior sets which image is current (the
 * state attributes and `--media-slideshow-current`) and the stylesheet moves
 * the slides over 250ms, or not at all under reduced motion.
 */

const SLIDE = '[data-media-slideshow-slide]';
const SLIDE_STATE = 'data-media-slideshow-state';
const SWIPE_THRESHOLD = 40;

Drupal.behaviors.mediaSlideshow = {
  attach(context) {
    const slideshows = once('media-slideshow', '.media-slideshow', context);

    slideshows.forEach((root) => {
      const slides = [...root.querySelectorAll(SLIDE)];
      const total = slides.length;
      const previousButton = root.querySelector(
        '.media-slideshow__control--previous',
      );
      const nextButton = root.querySelector('.media-slideshow__control--next');
      const viewport = root.querySelector('.media-slideshow__viewport');
      const track = root.querySelector('.media-slideshow__slides');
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
       * @param {number} index the 1-based index to show.
       */
      const goTo = (index) => {
        const target = Math.min(Math.max(index, 1), total);

        if (target !== current) {
          show(target);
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

      previousButton.addEventListener('click', () => goTo(current - 1));
      nextButton.addEventListener('click', () => goTo(current + 1));

      root.addEventListener('keydown', (e) => {
        if (e.defaultPrevented) {
          return;
        }

        const isLeft = e.key === 'ArrowLeft' || e.key === 'Left';
        const isRight = e.key === 'ArrowRight' || e.key === 'Right';

        if (isLeft) {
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
    });
  },
};
