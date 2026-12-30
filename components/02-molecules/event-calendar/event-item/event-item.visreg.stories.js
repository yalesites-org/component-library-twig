import eventItemTwig from './yds-event-item.twig';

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
 * Visual regression: every state of both variants on each section theme.
 */
export default {
  tags: ['visreg'],
  title: 'Molecules/Event Calendar/Event item/Visreg',
  parameters: {
    chromatic: { disableSnapshot: false },
    controls: { disable: true },
  },
};

const base = {
  event_item__title: 'Algebra seminar',
  event_item__time: '4:15 p.m.',
  event_item__place: 'Room 215',
  event_item__category: 'Seminar',
  event_item__speaker: 'Ada Lovelace, Analytical Engine Institute',
};

const states = [
  {},
  { event_item__past: true },
  { event_item__today: true },
  { event_item__hover: true },
  { event_item__focus: true },
  { event_item__place: '' },
  { event_item__speaker: '' },
  {
    event_item__title:
      'Workshop in arithmetic geometry and the Langlands program, with a very long title',
  },
];

const cell = (data, variant) =>
  `<div style="width: ${
    variant === 'in-day' ? '10rem' : '20rem'
  }">${eventItemTwig({
    ...base,
    ...data,
    event_item__variant: variant,
  })}</div>`;

const renderStates = (theme) =>
  createSectionWrapper(
    theme,
    `<div style="display: flex; flex-wrap: wrap; align-items: flex-start; gap: var(--size-spacing-5); padding: var(--size-spacing-5)">
      ${['list', 'in-day']
        .flatMap((variant) => states.map((data) => cell(data, variant)))
        .join('')}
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
