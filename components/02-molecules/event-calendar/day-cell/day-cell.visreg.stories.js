import dayCellTwig from './yds-day-cell.twig';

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
  title: 'Molecules/Event Calendar/Day cell/Visreg',
  parameters: {
    chromatic: { disableSnapshot: false },
    controls: { disable: true },
  },
};

const events = [
  { title: 'Algebra seminar', time: '4:15 p.m.', place: 'Room 215' },
  { title: 'Topology reading group', time: '6 p.m.', place: 'Online' },
  { title: 'Colloquium', time: '7 p.m.', place: 'Hall A' },
];
const bar = {
  title: 'Workshop in arithmetic geometry',
  date_range: 'Oct 5–7',
  label_range: 'October 5 to 7',
};

const gridBase = {
  day_cell__variant: 'grid',
  day_cell__number: '6',
  day_cell__label: 'Tuesday, October 6',
  day_cell__date: 'Tuesday, October 6',
  day_cell__has_events: true,
  day_cell__events: events.slice(0, 2),
};
const compactBase = {
  day_cell__variant: 'compact',
  day_cell__number: '6',
  day_cell__label: 'Tuesday, October 6, 2 events',
  day_cell__has_events: true,
  day_cell__event_count: 2,
};

const grids = [
  {},
  { day_cell__events: events },
  { day_cell__events: [], day_cell__has_events: false },
  { day_cell__today: true },
  { day_cell__past: true },
  {
    day_cell__other_month: true,
    day_cell__has_events: false,
    day_cell__events: [],
  },
  { day_cell__pointed_at: true, day_cell__bars: [bar] },
  { day_cell__expanded: true, day_cell__events: events },
].map((d) => ({ ...gridBase, ...d }));

const compacts = [
  {},
  { day_cell__today: true },
  { day_cell__selected: true },
  { day_cell__past: true },
  {
    day_cell__other_month: true,
    day_cell__has_events: false,
    day_cell__event_count: 0,
  },
  { day_cell__pointed_at: true, day_cell__band: 'middle' },
  { day_cell__event_count: 5 },
  { day_cell__band: 'start', day_cell__event_count: 1 },
  { day_cell__has_events: false, day_cell__event_count: 0 },
].map((d) => ({ ...compactBase, ...d }));

const renderStates = (theme) =>
  createSectionWrapper(
    theme,
    `<div style="display: flex; flex-wrap: wrap; align-items: flex-start; gap: var(--size-spacing-5); padding: var(--size-spacing-5)">
      ${grids
        .map((d) => `<div style="width: 12rem">${dayCellTwig(d)}</div>`)
        .join('')}
      ${compacts
        .map((d) => `<div style="width: 3.5rem">${dayCellTwig(d)}</div>`)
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
