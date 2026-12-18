import createGalleryViewer from '../gallery-viewer/gallery-viewer.mjs';
import setUpCaptions from '../gallery-viewer/viewer-captions.mjs';

Drupal.behaviors.mediaGridInteractive = {
  attach(context) {
    const mediaGrids = once(
      'media-grid-interactive',
      '.media-grid[data-media-grid-variation="interactive"]',
      context,
    );

    mediaGrids.forEach((grid) => {
      // Drupal re-runs attach when part of the page reloads (Layout Builder
      // after an edit). A second run would bind every listener again, so one
      // click on a caption toggle would open and then close it, and would
      // truncate an already-truncated caption. Set a grid up once only.
      if (grid.hasAttribute('data-media-grid-bound')) {
        return;
      }

      grid.setAttribute('data-media-grid-bound', 'true');

      const items = grid.querySelectorAll('.media-grid__image');
      const maximizeIcons = grid.querySelectorAll('.media-grid__maximize');
      const modal = grid.querySelector('.media-grid__modal');
      const modalMedia = grid.querySelectorAll('.media-grid-modal__media');
      const controls = grid.querySelectorAll('.media-grid-modal__control');
      const itemCount = grid.querySelectorAll('[data-media-grid-item]').length;
      const pagerItems = grid.querySelectorAll(
        '.media-grid-modal__pager-item:not(.media-grid-modal__pager-item--total)',
      );
      let swipeStartX;
      let swipeEndX;
      // Long captions collapse behind their expand toggle (shared with the
      // Slideshow, in ../gallery-viewer).
      const { expandCaption, measureCollapsed } = setUpCaptions(grid);

      // The viewer (open/close, which image shows, focus) lives in
      // ../gallery-viewer so another component can host it. This grid only
      // wires its own clicks, keys and swipes to it. Image indexes are 1-based.
      const viewer = createGalleryViewer({
        root: grid,
        itemCount,
        afterActivate: measureCollapsed,
        // A hash link can name a caption that is collapsed, so open it too.
        onHashTarget: expandCaption,
      });

      /**
       * handleItemClick
       * @description Open the viewer on the clicked item.
       */
      const handleItemClick = (item) => {
        const index = Number(
          item
            .closest('[data-media-grid-item]')
            .getAttribute('data-media-grid-item'),
        );
        viewer.open(index);
      };

      /**
       * handleSwipe
       * @description Support swiping modal items.
       */
      const handleSwipe = () => {
        // If swipe left, navigate to the next item.
        if (swipeEndX < swipeStartX) {
          viewer.next();
          // If swipe right, navigate to the previous item.
        } else if (swipeEndX > swipeStartX) {
          viewer.previous();
        }
      };

      // Capture the touch start position for the handleSwipe function.
      modal.addEventListener('touchstart', (e) => {
        swipeStartX = e.changedTouches[0].screenX;
      });

      // Capture the touch end position for the handleSwipe function.
      modal.addEventListener('touchend', (e) => {
        swipeEndX = e.changedTouches[0].screenX;
        handleSwipe();
      });

      // Click and drag (with a mouse) support.
      modalMedia.forEach((media) => {
        const Media = media;

        // Capture the mousedown position for the handleSwipe function.
        media.addEventListener('mousedown', (e) => {
          swipeStartX = e.clientX;
        });

        // Capture the mouseup position for the handleSwipe function.
        media.addEventListener('mouseup', (e) => {
          swipeEndX = e.clientX;
          handleSwipe();
        });

        // Disable browser default behaviors that apply to dragging images.
        Media.ondragstart = () => {
          return false;
        };
      });

      // Show modal when an item's image is clicked.
      items.forEach((item) => {
        item.addEventListener('click', () => {
          handleItemClick(item);
        });
      });

      // Show modal when an item's maximize icon is clicked.
      maximizeIcons.forEach((icon) => {
        icon.addEventListener('click', () => {
          handleItemClick(icon);
        });
      });

      // Navigate to selected pager item.
      pagerItems.forEach((pagerItem, index) => {
        pagerItem.addEventListener('click', () => {
          viewer.show(index + 1);
        });
      });

      // Handle modal control clicks.
      controls.forEach((control) => {
        control.addEventListener('click', () => {
          switch (true) {
            // Close modal when the "close" button is clicked.
            case /--close/.test(control.className):
              viewer.close();
              break;
            // Navigate to the previous item.
            case /--previous/.test(control.className):
              viewer.previous();
              break;
            // Navigate to the next item.
            case /--next/.test(control.className):
              viewer.next();
              break;
            default:
              break;
          }
        });
      });

      // Close modal when the "backdrop" is clicked.
      grid.addEventListener('click', (e) => {
        const classesToCheck = [
          'media-grid-modal__inner',
          'media-grid-modal__item',
        ];

        if (
          classesToCheck.some((className) =>
            e.target.classList.contains(className),
          )
        ) {
          viewer.close();
        }
      });

      viewer.openFromHash(window.location.hash, context);

      // A hash can also arrive after load, from an in-page link or the
      // browser restoring one.
      //
      // One page-level listener that looks up the owning grid, rather than
      // one listener per grid: a per-grid listener on window outlives the
      // grid, so an AJAX re-render would leave it holding this whole closure
      // - grid, modal, items, captions - alive for the life of the page,
      // once per grid replaced. Publishing the opener on the element instead
      // means the only reference to it is the element itself, which is
      // collectable once detached.
      const gridElement = grid;

      gridElement.ysOpenFromHash = viewer.openFromHash;

      const root = document.documentElement;

      if (!root.hasAttribute('data-media-grid-hash-bound')) {
        root.setAttribute('data-media-grid-hash-bound', 'true');
        window.addEventListener('hashchange', () => {
          const { hash } = window.location;
          const target = document.getElementById(hash.replace(/^#/, ''));
          const owner =
            target &&
            target.closest(
              '.media-grid[data-media-grid-variation="interactive"]',
            );

          if (owner && owner.ysOpenFromHash) {
            owner.ysOpenFromHash(hash, document);
          }
        });
      }

      // Handle key presses.
      grid.addEventListener(
        'keydown',
        (e) => {
          if (e.defaultPrevented) {
            return;
          }

          switch (e.key) {
            case 'Esc':
            case 'Escape':
              // Close modal on escape key press.
              viewer.close();
              break;
            case 'Left':
            case 'ArrowLeft':
              // Navigate to the previous item.
              viewer.previous();
              break;
            case 'Right':
            case 'ArrowRight':
              // Navigate to the next item.
              viewer.next();
              break;
            default:
              return;
          }

          e.preventDefault();
        },
        true,
      );
    });
  },
};
