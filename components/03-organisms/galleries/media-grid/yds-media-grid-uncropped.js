/**
 * Places each Uncropped gallery photo in the shortest column. The list itself
 * is never reordered, so tab order and viewer order match the editor's order.
 * Each item spans its height plus the gap in 2px grid rows. Not 1px: Firefox
 * stops at 10,000 grid lines, which a long gallery would reach.
 */
const ROW_HEIGHT = 2;

Drupal.behaviors.mediaGridUncropped = {
  attach(context) {
    // Without it the CSS grid still shows every photo, in plain rows.
    if (typeof ResizeObserver === 'undefined') return;

    const lists = once(
      'media-grid-uncropped',
      '.media-grid[data-media-grid-layout="uncropped"] .media-grid__items',
      context,
    );

    lists.forEach((list) => {
      const items = Array.from(list.children);

      const place = () => {
        const gap = parseFloat(getComputedStyle(list).columnGap) || 0;
        const heights = items.map(
          (item) => item.firstElementChild.getBoundingClientRect().height,
        );

        list.setAttribute('data-media-grid-placed', '');
        items.forEach((item, index) => {
          const { style } = item;
          style.gridRowEnd = `span ${Math.round(
            (heights[index] + gap) / ROW_HEIGHT,
          )}`;
        });
      };

      // A photo changes size when its image loads or the block is resized.
      // Placing on the next frame avoids ResizeObserver's loop error.
      const observer = new ResizeObserver(() => requestAnimationFrame(place));
      items.forEach((item) => observer.observe(item.firstElementChild));
    });
  },
};
