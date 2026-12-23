import dayCellTwig from './yds-day-cell.twig';
import componentProps from './day-cell-props.yml';
import { toArgTypes, toArgs } from '../../../_storybook/component-props';

import '../../../00-tokens/effects/yds-animate';

/**
 * Storybook Definition.
 * One story per state, plus a Playground that exposes every prop as a Control.
 * The parent sets width; the wrappers stand in for a Full month column
 * (grid) and a Compact month column (compact).
 */
export default {
  title: 'Molecules/Event Calendar/Day cell',
  tags: ['!dev'],
  argTypes: toArgTypes(componentProps),
  args: toArgs(componentProps),
};

const events = [
  {
    title: 'Algebra seminar',
    url: '#',
    time: '4:15 p.m.',
    place: 'Room 215',
    category: 'Seminar',
  },
  {
    title: 'Topology reading group',
    url: '#',
    time: '6 p.m.',
    place: 'Online',
  },
  { title: 'Colloquium', url: '#', time: '7 p.m.', place: 'Hall A' },
  { title: 'Office hours', url: '#', time: '9 a.m.' },
];
const bar = {
  title: 'Workshop in arithmetic geometry',
  date_range: 'Oct 5–7',
  label_range: 'October 5 to 7',
  url: '#',
};

const wrap = (html, width) =>
  `<div style="padding: var(--size-spacing-5); width: ${width}; box-sizing: border-box">${html}</div>`;

const grid = (data = {}) =>
  wrap(
    dayCellTwig({
      day_cell__variant: 'grid',
      day_cell__number: '6',
      day_cell__label: 'Tuesday, October 6',
      day_cell__date: 'Tuesday, October 6',
      day_cell__has_events: true,
      day_cell__events: events.slice(0, 2),
      ...data,
    }),
    '12rem',
  );

const compact = (data = {}) =>
  wrap(
    dayCellTwig({
      day_cell__variant: 'compact',
      day_cell__number: '6',
      day_cell__label: 'Tuesday, October 6, 2 events',
      day_cell__has_events: true,
      day_cell__event_count: 2,
      ...data,
    }),
    '3.5rem',
  );

export const Playground = (args) =>
  wrap(
    dayCellTwig({
      day_cell__variant: args.variant,
      day_cell__number: args.number,
      day_cell__label: args.label,
      day_cell__date: args.date,
      day_cell__has_events: args.hasEvents,
      day_cell__today: args.today,
      day_cell__selected: args.selected,
      day_cell__past: args.past,
      day_cell__other_month: args.otherMonth,
      day_cell__pointed_at: args.pointedAt,
      day_cell__expanded: args.expanded,
      day_cell__max_events: Number(args.maxEvents),
      day_cell__show_place: args.showPlace,
      day_cell__min_height: args.minHeight,
      day_cell__event_count: args.eventCount,
      day_cell__band: args.band,
      day_cell__events: events,
      day_cell__bars: [],
    }),
    args.variant === 'compact' ? '3.5rem' : '12rem',
  );

// Grid variant
export const GridHasEvents = () =>
  grid({ day_cell__events: events.slice(0, 2) });
export const GridMoreEvents = () => grid({ day_cell__events: events });
export const GridOneMoreEvent = () =>
  grid({ day_cell__events: events.slice(0, 3) });
export const GridEmpty = () =>
  grid({
    day_cell__events: [],
    day_cell__has_events: false,
    day_cell__label: 'Tuesday, October 6, no events',
  });
export const GridToday = () => grid({ day_cell__today: true });
export const GridPast = () => grid({ day_cell__past: true });
export const GridOtherMonth = () =>
  grid({
    day_cell__other_month: true,
    day_cell__number: '30',
    day_cell__events: [],
    day_cell__has_events: false,
    day_cell__label: 'September 30 (previous month)',
  });
export const GridPointedAtSpan = () =>
  grid({
    day_cell__pointed_at: true,
    day_cell__bars: [bar],
    day_cell__events: events.slice(0, 1),
  });
export const GridMultiDayBar = () =>
  grid({ day_cell__bars: [bar], day_cell__events: events });
export const GridExpanded = () =>
  grid({ day_cell__expanded: true, day_cell__events: events });
export const GridNoPlace = () =>
  grid({ day_cell__show_place: false, day_cell__events: events.slice(0, 2) });

// Compact variant
export const CompactHasEvents = () => compact();
export const CompactToday = () => compact({ day_cell__today: true });
export const CompactSelected = () => compact({ day_cell__selected: true });
export const CompactPast = () => compact({ day_cell__past: true });
export const CompactOtherMonth = () =>
  compact({
    day_cell__other_month: true,
    day_cell__number: '30',
    day_cell__has_events: false,
    day_cell__event_count: 0,
    day_cell__label: 'September 30 (previous month)',
  });
export const CompactEmpty = () =>
  compact({
    day_cell__has_events: false,
    day_cell__event_count: 0,
    day_cell__label: 'Tuesday, October 6, no events',
  });
export const CompactPointedAtSpan = () =>
  compact({ day_cell__pointed_at: true, day_cell__band: 'middle' });
export const CompactOverflow = () =>
  compact({
    day_cell__event_count: 5,
    day_cell__label: 'Tuesday, October 6, 5 events',
  });
export const CompactMultiDayBand = () =>
  compact({ day_cell__band: 'start', day_cell__event_count: 1 });
