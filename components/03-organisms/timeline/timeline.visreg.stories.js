import timelineTwig from './yds-timeline.twig';
import imageTwig from '../../01-atoms/images/image/yds-image.twig';
import imageData from '../../01-atoms/images/image/image.yml';
import timelineData from './timeline.yml';

import './yds-timeline';

import {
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

// timeline.yml with the image flags replaced by a rendered placeholder image, as
// Drupal passes them to the template.
const timelineItems = timelineData.timeline__items.map((item) => ({
  ...item,
  timeline__item__image: item.timeline__item__image
    ? imageTwig(imageData.responsive_images['3x2'])
    : null,
}));

/**
 * Storybook Definition.
 */
export default {
  tags: ['visreg'],
  title: 'Organisms/Timeline/Visreg',
  parameters: {
    chromatic: { disableSnapshot: false },
    layout: 'fullscreen',
    controls: { disable: true },
  },
};

const layouts = ['vertical', 'collapsed', 'horizontal'];

const renderTimeline = (layout, items = timelineItems) =>
  timelineTwig({
    timeline__heading: timelineData.timeline__heading,
    timeline__content: timelineData.timeline__content,
    timeline__layout: layout,
    timeline__items: items,
  });

const renderGlobalTheme = () => `
  ${createThemeVariations(
    (theme) =>
      createSectionWrapper(theme, renderTimeline('vertical', timelineItems), {
        width: 'content',
        primaryWidth: '100%',
      }),
    sectionThemes,
    'All Section Theme Variations',
    '',
    'Section Theme',
  )}
  ${createVariations(
    (layout) =>
      createSectionWrapper('default', renderTimeline(layout), {
        width: layout === 'horizontal' ? 'site' : 'content',
        primaryWidth: '100%',
      }),
    layouts,
    'All Layout Variations',
    '',
    'Layout',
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
