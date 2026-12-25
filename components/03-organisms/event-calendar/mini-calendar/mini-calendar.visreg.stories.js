import miniCalendarTwig from './yds-mini-calendar.twig';
import month from './mini-calendar.fixtures.mjs';

import '../../../00-tokens/effects/yds-animate';

import {
  globalThemeLabels,
  globalThemes,
  sectionThemes,
} from '../../../_storybook/theme-constants';
import { createGlobalThemeStories } from '../../../_storybook/global-theme-stories.mjs';
import {
  createSectionWrapper,
  createThemeVariations,
} from '../../../_storybook/playground-utils';

/**
 * Visual regression: the calendar with a selected day, on each section theme.
 */
export default {
  tags: ['visreg'],
  title: 'Organisms/Event Calendar/Mini calendar/Visreg',
  parameters: {
    chromatic: { disableSnapshot: false },
    controls: { disable: true },
  },
};

const renderStates = (theme) =>
  createSectionWrapper(
    theme,
    `<div style="box-sizing: content-box; width: 24rem; max-width: calc(100% - 2 * var(--size-spacing-5)); padding: var(--size-spacing-5)">
      ${miniCalendarTwig({
        mini_calendar__heading: 'October 2026',
        mini_calendar__weeks: month({ selected: 28 }),
      })}
    </div>`,
  );

const renderGlobalTheme = () =>
  createThemeVariations(
    renderStates,
    sectionThemes,
    'All Section Theme Variations',
    'The calendar on each section theme, for visual regression testing.',
    'Section Theme',
  );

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
