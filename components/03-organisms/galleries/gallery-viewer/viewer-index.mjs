/**
 * Index arithmetic for the gallery's full-screen viewer.
 *
 * Image indexes are 1-BASED: the first image is 1 and the last is `count`.
 * That matches the `data-media-grid-item` and `data-media-grid-modal-item`
 * attributes in the markup and the pager's position, so an index read from the
 * DOM can be used as-is. Do not convert to 0-based at this boundary.
 *
 * The viewer WRAPS at both ends (next from the last image shows the first).
 * A caller that must stop at the ends, such as the Slideshow, clamps with its
 * own rule instead of using these.
 */

/**
 * @param {number} index the current 1-based index.
 * @param {number} count how many images there are.
 * @returns {number} the 1-based index after `index`, wrapping to 1.
 */
export const nextIndex = (index, count) => (index === count ? 1 : index + 1);

/**
 * @param {number} index the current 1-based index.
 * @param {number} count how many images there are.
 * @returns {number} the 1-based index before `index`, wrapping to `count`.
 */
export const previousIndex = (index, count) =>
  index === 1 ? count : index - 1;

/**
 * @param {string} hash a URL fragment, with or without its leading '#'.
 * @returns {string} the element id the fragment names ('' when none).
 */
export const idFromHash = (hash) => hash.replace(/^#/, '');
