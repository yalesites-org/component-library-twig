import monthHeaderTwig from './yds-month-header.twig';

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
 * Visual regression: every state on each section theme.
 */
export default {
  tags: ['visreg'],
  title: 'Molecules/Event Calendar/Month header/Visreg',
  parameters: {
    chromatic: { disableSnapshot: false },
    controls: { disable: true },
  },
};

const base = { month_header__heading: 'October 2026' };

const states = [
  {},
  { month_header__heading: 'September 2026', month_header__past: true },
  {
    month_header__heading: 'September 2026',
    month_header__past: true,
    month_header__prev_disabled: true,
  },
  {
    month_header__heading: 'October 2027',
    month_header__next_disabled: true,
  },
];

const renderStates = (theme) =>
  createSectionWrapper(
    theme,
    `<div style="display: flex; flex-direction: column; gap: var(--size-spacing-5); padding: var(--size-spacing-5); width: 36rem">
      ${states.map((data) => monthHeaderTwig({ ...base, ...data })).join('')}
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
