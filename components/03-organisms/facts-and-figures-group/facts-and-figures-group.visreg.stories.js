import factsAndFiguresGroupTwig from './yds-facts-and-figures-group.twig';
import factsAndFiguresGroupData from './facts-and-figures-group.yml';
import factsAndFiguresData from '../../02-molecules/facts-and-figures/facts-and-figures.yml';
import imageData from '../../01-atoms/images/image/image.yml';

import {
  componentThemes,
  globalThemeLabels,
  globalThemes,
  sectionThemes,
} from '../../_storybook/theme-constants';
import { createGlobalThemeStories } from '../../_storybook/global-theme-stories.mjs';
import {
  createSectionWrapper,
  createThemeVariations,
  createVariations,
} from '../../_storybook/playground-utils';

/**
 * Storybook Definition.
 */
export default {
  tags: ['visreg'],
  title: 'Organisms/Facts and Figures Group/Visreg',
  parameters: {
    chromatic: { disableSnapshot: false },
    layout: 'fullscreen',
    controls: { disable: true },
  },
};

// Lists go in the intro and in every fact, alternating bulleted and
// numbered. One row of facts per render keeps the snapshot short.
const lists = [
  factsAndFiguresData.facts_and_figures__content__bulleted_list,
  factsAndFiguresData.facts_and_figures__content__numbered_list,
];
const gridColumns = { two: 2, three: 3, four: 4 };

const renderFactsAndFigures = (theme, style = 'basic', options = {}) => {
  const {
    withLists = false,
    gridCount = 'three',
    alignment = 'left',
  } = options;

  const items = withLists
    ? factsAndFiguresGroupData.facts_and_figures__group
        .slice(0, gridColumns[gridCount])
        .map((item, index) => ({
          ...item,
          facts_and_figures__group__content: lists[index % lists.length],
        }))
    : factsAndFiguresGroupData.facts_and_figures__group;

  // Spread last into the template, so overrides belong here, after the data.
  const customData = {
    ...factsAndFiguresGroupData,
    ...(withLists && {
      facts_and_figures__group__content:
        factsAndFiguresGroupData.facts_and_figures__group__content__list,
    }),
    facts_and_figures__group: items.map((item) => ({
      ...item,
      facts_and_figures__presentation_style: style,
      facts_and_figures__has_icon: 'false',
      facts_and_figures__icon_name: null,
    })),
  };

  return factsAndFiguresGroupTwig({
    facts_and_figures__group__heading:
      factsAndFiguresGroupData.facts_and_figures__group__heading,
    facts_and_figures__group__content:
      factsAndFiguresGroupData.facts_and_figures__group__content,
    facts_and_figures__group__has_icon: 'false',
    facts_and_figures__group__grid_count: gridCount,
    facts_and_figures__group__alignment: alignment,
    facts_and_figures__group__presentation_style: style,
    facts_and_figures__group__theme: theme,
    facts_and_figures__group__bg_image: false,
    ...customData,
    ...imageData.responsive_images['16x9'],
  });
};

/**
 * Presentation style, column count and alignment do not vary by global theme,
 * so they get stories of their own rather than being repeated in every global
 * theme story. Repeated, they pushed each global theme story past the snapshot
 * pixel ceiling.
 */
export const PresentationStyleVariations = () =>
  createVariations(
    (style) =>
      createSectionWrapper('one', renderFactsAndFigures('one', style), {
        width: 'site',
        primaryWidth: '100%',
      }),
    ['basic', 'with-icon', 'icon-only'],
    'All Presentation Style Variations',
    '',
    'Presentation Style',
  );

export const ColumnCountVariationsWithLists = () =>
  createVariations(
    (gridCount) =>
      createSectionWrapper(
        'one',
        renderFactsAndFigures('one', 'basic', {
          withLists: true,
          gridCount,
          alignment: 'center',
        }),
        { width: 'site', primaryWidth: '100%' },
      ),
    Object.keys(gridColumns),
    'Column Count Variations With Lists, Centered',
    'The narrowest columns and centered alignment are the hardest case for a list.',
    'Columns',
  );

const renderGlobalTheme = () => `
  ${createThemeVariations(
    (theme) =>
      createSectionWrapper(theme, renderFactsAndFigures('one'), {
        width: 'site',
        primaryWidth: '100%',
      }),
    sectionThemes,
    'All Section Theme Variations',
    '',
    'Section Theme',
  )}
  ${createThemeVariations(
    (theme) =>
      createSectionWrapper('one', renderFactsAndFigures(theme), {
        width: 'site',
        primaryWidth: '100%',
      }),
    componentThemes,
    'All Facts and Figures Group Theme Variations',
    '',
    'Facts and Figures Group Theme',
  )}
  ${createThemeVariations(
    (theme) =>
      createSectionWrapper(
        'one',
        renderFactsAndFigures(theme, 'basic', { withLists: true }),
        { width: 'site', primaryWidth: '100%' },
      ),
    componentThemes,
    'All Facts and Figures Group Theme Variations With Lists',
    'List markers take the content color, so they share its contrast.',
    'Facts and Figures Group Theme',
  )}
`;

const themeStories = createGlobalThemeStories(
  renderGlobalTheme,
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

/**
 * Item counts for each column count. Counts do not vary by theme, so one theme
 * is enough (YaleSites-Internal#2514).
 */
const factItems = (count) => {
  const facts = factsAndFiguresGroupData.facts_and_figures__group;

  return Array.from({ length: count }, (_, index) => ({
    ...facts[index % facts.length],
    facts_and_figures__has_icon: 'false',
  }));
};

const renderItemCounts = (gridCount) =>
  createSectionWrapper(
    'one',
    createVariations(
      (count) =>
        factsAndFiguresGroupTwig({
          ...factsAndFiguresGroupData,
          facts_and_figures__group__has_icon: 'false',
          facts_and_figures__group__grid_count: gridCount,
          facts_and_figures__group__alignment: 'left',
          facts_and_figures__group__presentation_style: 'basic',
          facts_and_figures__group__theme: 'one',
          facts_and_figures__group__bg_image: false,
          facts_and_figures__group: factItems(count),
        }),
      [1, 3, 12],
      `Item Counts, ${gridCount} columns`,
      '',
      'Items',
    ),
    { width: 'site', primaryWidth: '100%' },
  );

export const ItemCountsTwoColumns = () => renderItemCounts('two');

export const ItemCountsThreeColumns = () => renderItemCounts('three');

export const ItemCountsFourColumns = () => renderItemCounts('four');
