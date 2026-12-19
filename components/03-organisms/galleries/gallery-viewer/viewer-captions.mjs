const CAPTION_SELECTOR = '.media-grid-modal__content';
const CAPTION_TOGGLE = '.media-grid-modal__toggle-caption';
const CAPTION_TEXT = '.media-grid-modal__text';
const CAPTION_HEADING = '.media-grid-modal__heading';
const HEIGHT_PROPERTY = '--modal-content-item-height';
const MAX_LENGTH = 100;

/**
 * Takes a string and cuts it at `maxLength`.
 * @param {string} captionContent the full caption text.
 * @param {number} maxLength the longest preview to keep.
 * @returns {string} the text, cut when it is longer than `maxLength`.
 */
const truncateCaption = (captionContent, maxLength) =>
  captionContent.length > maxLength
    ? captionContent.slice(0, maxLength)
    : captionContent;

/**
 * setUpCaptions
 * @description Collapses the long captions in a gallery's full-screen viewer
 * behind their expand toggle. Shared by every component that hosts the viewer,
 * so a caption opens the same way whether the Grid or the Slideshow opened it.
 *
 * A caption is collapsible when it has a toggle and something to hide: any
 * body when there is a heading (the heading shows alone), otherwise a body
 * longer than 100 characters.
 *
 * @param {Element} root the element holding the viewer's captions.
 * @returns {{expandCaption: Function, measureCollapsed: Function}} the two
 *   hooks the viewer needs: `expandCaption(caption)` for a hash link that
 *   names a collapsed caption, and `measureCollapsed()` for the viewer's
 *   `afterActivate`.
 */
const setUpCaptions = (root) => {
  // Captions that collapse behind the expand toggle. Their collapsed height
  // is measured on first open (see measureCollapsed below), not at attach,
  // because the modal is `display: none` while inactive and offsetHeight
  // would read 0.
  const collapsibleCaptions = [];

  /**
   * expandCaption
   * @description Expands a truncated caption, if it has a toggle.
   * @param {Element} caption the modal caption to expand.
   */
  const expandCaption = (caption) => {
    const toggle = caption.querySelector(CAPTION_TOGGLE);

    // Only a caption long enough to have been truncated has a working
    // toggle; a short one is already showing in full. Clicking it reuses
    // the existing handler rather than duplicating its height bookkeeping.
    if (toggle && toggle.getAttribute('aria-expanded') === 'false') {
      toggle.click();
    }
  };

  /**
   * measureCollapsed
   * @description Measures each truncated caption's collapsed height once.
   * Call it once the modal is displayed (offsetHeight is 0 while the modal is
   * `display: none`, so this cannot be measured at attach time).
   */
  const measureCollapsed = () => {
    collapsibleCaptions.forEach((caption) => {
      if (!caption.style.getPropertyValue(HEIGHT_PROPERTY)) {
        caption.style.setProperty(HEIGHT_PROPERTY, `${caption.offsetHeight}px`);
      }
    });
  };

  // Set variables for each modal content/caption.
  root.querySelectorAll(CAPTION_SELECTOR).forEach((imageCaption) => {
    const captionContent = imageCaption.querySelector(CAPTION_TEXT);
    const toggleCaption = imageCaption.querySelector(CAPTION_TOGGLE);
    const captionHeading = imageCaption.querySelector(CAPTION_HEADING);
    const hasHeading = !!captionHeading;

    // A cheap early-out: with neither present there is nothing to collapse.
    // Not load-bearing any more — the toggle gate below rejects that case on
    // its own — but it keeps the caption work visibly scoped to captions.
    if (!captionContent && !hasHeading) {
      return;
    }

    const fullCaption = captionContent ? captionContent.textContent.trim() : '';

    if (hasHeading && captionContent) {
      captionContent.classList.add('media-grid-modal__text--has-heading');
    }

    // A heading hides the caption body entirely via CSS while
    // collapsed, so any non-empty body counts as hidden content;
    // without a heading it's only hidden once truncation kicks in.
    const hasHiddenContent = hasHeading
      ? fullCaption.length > 0
      : fullCaption.length > MAX_LENGTH;

    if (!toggleCaption || !hasHiddenContent) {
      return;
    }

    let truncatedCaption;
    let fullCaptionNodes;

    // The SCSS one-line clamp keys off this, so it has to be set here
    // with the toggle — a caption with no way to expand must never clamp.
    imageCaption.setAttribute('is-expanded', 'false');

    if (!hasHeading) {
      truncatedCaption = truncateCaption(fullCaption, MAX_LENGTH);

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
    toggleCaption.addEventListener('click', (e) => {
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
          HEIGHT_PROPERTY,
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
          HEIGHT_PROPERTY,
          `${imageCaption.offsetHeight}px`,
        );
      }
    });
  });

  return { expandCaption, measureCollapsed };
};

export default setUpCaptions;
