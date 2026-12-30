// Twig templates.
import mediaGridTwig from './media-grid/yds-media-grid.twig';

// Data files.
import mediaGridData from './media-grid/media-grid.yml';

import {
  globalThemeLabels,
  globalThemes,
} from '../../_storybook/theme-constants';
import { createGlobalThemeStories } from '../../_storybook/global-theme-stories.mjs';
import { createVariations } from '../../_storybook/playground-utils';

/**
 * Storybook Definition.
 *
 * The closed grid at 1, 3 and 12 items, in both variations. These live apart
 * from `gallery.visreg.stories.js` because every story there opens the modal
 * (YaleSites-Internal#2514).
 */
export default {
  tags: ['visreg'],
  title: 'Organisms/Galleries/Visreg/Item Counts',
  parameters: {
    chromatic: { disableSnapshot: false },
    layout: 'fullscreen',
    controls: { disable: true },
  },
};

// The fixture has 11 items, so 12 repeats the first one.
const gridItems = (count) => {
  const items = mediaGridData.media_grid__items;

  return Array.from(
    { length: count },
    (_, index) => items[index % items.length],
  );
};

const renderGrids = () =>
  ['basic', 'interactive']
    .map((variation) =>
      createVariations(
        (count) =>
          mediaGridTwig({
            ...mediaGridData,
            media_grid__variation: variation,
            media_grid__items: gridItems(count),
          }),
        [1, 3, 12],
        `Item Counts, ${variation} grid`,
        '',
        'Items',
      ),
    )
    .join('');

const themeStories = createGlobalThemeStories(
  renderGrids,
  globalThemes,
  globalThemeLabels,
);

export const OldBlues = themeStories.one;
export const NewHavenGreen = themeStories.two;
export const ShorelineSummer = themeStories.three;
export const Onha = themeStories.four;
export const ItsYourYale = themeStories.five;
export const AI = themeStories.six;
export const WhitneyHumanitiesCenter = themeStories.seven;

ItsYourYale.storyName = 'It’s Your Yale';
