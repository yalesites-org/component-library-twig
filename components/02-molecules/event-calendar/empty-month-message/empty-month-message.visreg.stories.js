import emptyMonthMessageTwig from './yds-empty-month-message.twig';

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
 * Visual regression: with next event and no future events, on each section theme.
 */
export default {
  tags: ['visreg'],
  title: 'Molecules/Event Calendar/Empty month message/Visreg',
  parameters: {
    chromatic: { disableSnapshot: false },
    controls: { disable: true },
  },
};

const renderStates = (theme) =>
  createSectionWrapper(
    theme,
    `<div style="display: flex; flex-direction: column; gap: var(--size-spacing-7); padding: var(--size-spacing-5)">
      ${emptyMonthMessageTwig({
        empty_month_message__month: 'November',
        empty_month_message__next_label: 'Tuesday, December 1',
      })}
      ${emptyMonthMessageTwig({ empty_month_message__month: 'November' })}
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
