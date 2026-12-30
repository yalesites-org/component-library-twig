import eventGroupTwig from './yds-event-group.twig';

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
  title: 'Molecules/Event Calendar/Event group/Visreg',
  parameters: {
    chromatic: { disableSnapshot: false },
    controls: { disable: true },
  },
};

const event = {
  title: 'Algebra seminar',
  url: '#',
  time: '4:15 p.m.',
  place: 'Room 215',
  category: 'Seminar',
  speaker: 'Ada Lovelace, Analytical Engine Institute',
};

const base = {
  event_group__weekday: 'Tue',
  event_group__date: '27',
  event_group__label: 'Tuesday, October 27',
  event_group__events: [event, { ...event, title: 'Open studio hours' }],
};

const states = [
  {},
  { event_group__today: true },
  { event_group__past: true },
  {
    event_group__range: true,
    event_group__weekday: 'Thu–Sat',
    event_group__date: '15–17',
    event_group__events: [event],
  },
  {
    event_group__note: 'Continues from Tuesday, September 29',
    event_group__events: [event],
  },
  { event_group__note: 'Day 2 of 3', event_group__events: [event] },
];

const renderStates = (theme) =>
  createSectionWrapper(
    theme,
    `<div style="display: flex; flex-direction: column; gap: var(--size-spacing-5); padding: var(--size-spacing-5); width: 36rem">
      ${states.map((data) => eventGroupTwig({ ...base, ...data })).join('')}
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
