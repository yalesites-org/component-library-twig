import resultsBarTwig from './yds-results-bar.twig';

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
 * Visual regression: 1 match, many matches and 0 matches, on each section theme.
 */
export default {
  tags: ['visreg'],
  title: 'Molecules/Event Calendar/Results bar/Visreg',
  parameters: {
    chromatic: { disableSnapshot: false },
    controls: { disable: true },
  },
};

const renderStates = (theme) =>
  createSectionWrapper(
    theme,
    `<div style="display: flex; flex-direction: column; gap: var(--size-spacing-7); padding: var(--size-spacing-5)">
      ${resultsBarTwig({
        results_bar__count: 1,
        results_bar__query: 'lecture',
        results_bar__filters: ['From October 2026 on'],
      })}
      ${resultsBarTwig({
        results_bar__count: 3,
        results_bar__query: 'lecture',
        results_bar__filters: ['From October 2026 on'],
      })}
      ${resultsBarTwig({
        results_bar__count: 0,
        results_bar__query: 'lecture',
        results_bar__filters: ['From October 2026 on'],
      })}
    </div>`,
  );

const renderGlobalTheme = () =>
  createThemeVariations(
    renderStates,
    sectionThemes,
    'All Section Theme Variations',
    'Every state on each section theme, for visual regression testing.',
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
