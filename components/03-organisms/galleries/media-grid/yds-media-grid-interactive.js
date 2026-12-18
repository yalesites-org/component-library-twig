import createGalleryViewer from '../gallery-viewer/gallery-viewer.mjs';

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
      // Captions that collapse behind the expand toggle. Their collapsed height
      // is measured on first open (see afterActivate below), not at attach, because
      // the modal is `display: none` while inactive and offsetHeight would read 0.
      const collapsibleCaptions = [];

      /**
       * expandCaption
       * @description Expands a truncated caption, if it has a toggle.
       * @param {Element} caption the modal caption to expand.
       */
      const expandCaption = (caption) => {
        const toggle = caption.querySelector(
          '.media-grid-modal__toggle-caption',
        );

        // Only a caption long enough to have been truncated has a working
        // toggle; a short one is already showing in full. Clicking it reuses
        // the existing handler rather than duplicating its height bookkeeping.
        if (toggle && toggle.getAttribute('aria-expanded') === 'false') {
          toggle.click();
        }
      };

      // The viewer (open/close, which image shows, focus) lives in
      // ../gallery-viewer so another component can host it. This grid only
      // wires its own clicks, keys and swipes to it. Image indexes are 1-based.
      const viewer = createGalleryViewer({
        root: grid,
        itemCount,
        // Now that the modal is displayed, measure each truncated caption's
        // collapsed height once (offsetHeight is 0 while the modal is
        // `display: none`, so this cannot be measured at attach time).
        afterActivate: () => {
          collapsibleCaptions.forEach((caption) => {
            if (
              !caption.style.getPropertyValue('--modal-content-item-height')
            ) {
              caption.style.setProperty(
                '--modal-content-item-height',
                `${caption.offsetHeight}px`,
              );
            }
          });
        },
        // A hash link can name a caption that is collapsed, so open it too.
        onHashTarget: expandCaption,
      });

      /**
       * toggleCaptions
       * @description toggleCaptions truncates long captions visible in the modal.
       */

      // Truncate caption function
      // Take a string and a maxlength parameter
      // slice the string starting at 0 and ending at maxLength.
      function handleCaptionTruncation(captionContent, maxLength) {
        return captionContent.length > maxLength
          ? captionContent.slice(0, maxLength)
          : captionContent;
      }

      // Get all modal content.
      const imageCaptions = grid.querySelectorAll('.media-grid-modal__content');

      // Set variables for each modal content/caption.
      imageCaptions.forEach((imageCaption) => {
        const captionContent = imageCaption.querySelector(
          '.media-grid-modal__text',
        );

        const toggleCaption = imageCaption.querySelector(
          '.media-grid-modal__toggle-caption',
        );

        const captionHeading = imageCaption.querySelector(
          '.media-grid-modal__heading',
        );

        const hasHeading = !!captionHeading;

        // A cheap early-out: with neither present there is nothing to collapse.
        // Not load-bearing any more — the toggle gate below rejects that case on
        // its own — but it keeps the caption work visibly scoped to captions.
        if (captionContent || hasHeading) {
          const maxLength = 100;

          const fullCaption = captionContent
            ? captionContent.textContent.trim()
            : '';

          if (hasHeading && captionContent) {
            captionContent.classList.add('media-grid-modal__text--has-heading');
          }

          // A heading hides the caption body entirely via CSS while
          // collapsed, so any non-empty body counts as hidden content;
          // without a heading it's only hidden once truncation kicks in.
          const hasHiddenContent = hasHeading
            ? fullCaption.length > 0
            : fullCaption.length > maxLength;

          if (toggleCaption && hasHiddenContent) {
            let truncatedCaption;
            let fullCaptionNodes;

            // The SCSS one-line clamp keys off this, so it has to be set here
            // with the toggle — a caption with no way to expand must never clamp.
            imageCaption.setAttribute('is-expanded', 'false');

            if (!hasHeading) {
              truncatedCaption = handleCaptionTruncation(
                fullCaption,
                maxLength,
              );

              // The collapsed preview is plain text, since a string slice cannot
              // preserve markup. Keep the original nodes so expanding puts the
              // editor's links back instead of more plain text.
              fullCaptionNodes = [...captionContent.childNodes];
              captionContent.textContent = `${truncatedCaption}...`;
            }

            // toggleCaption: set default attributes
            toggleCaption.setAttribute('aria-expanded', 'false');
            toggleCaption.setAttribute('aria-label', 'expand');
            toggleCaption.style.setProperty('display', 'inline');

            collapsibleCaptions.push(imageCaption);

            // Toggle the full caption when the "circle plus" toggle is clicked
            toggleCaption.addEventListener('click', function _(e) {
              e.preventDefault();
              const isCurrentlyExpanded =
                imageCaption.getAttribute('is-expanded') === 'true';

              if (!isCurrentlyExpanded) {
                toggleCaption.setAttribute('aria-expanded', 'true');
                toggleCaption.setAttribute('aria-label', 'collapse');
                if (!hasHeading) {
                  captionContent.replaceChildren(...fullCaptionNodes);
                }
                imageCaption.setAttribute('is-expanded', 'true');
                imageCaption.style.setProperty(
                  '--modal-content-item-height',
                  `${imageCaption.scrollHeight}px`,
                );
              } else {
                toggleCaption.setAttribute('aria-expanded', 'false');
                toggleCaption.setAttribute('aria-label', 'expand');
                if (!hasHeading) {
                  captionContent.textContent = `${truncatedCaption}...`;
                }
                imageCaption.setAttribute('is-expanded', 'false');
                imageCaption.style.setProperty(
                  '--modal-content-item-height',
                  `${imageCaption.offsetHeight}px`,
                );
              }
            });
          }
        }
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
