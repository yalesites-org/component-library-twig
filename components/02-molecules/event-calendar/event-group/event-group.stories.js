import eventGroupTwig from './yds-event-group.twig';
import componentProps from './event-group-props.yml';
import { toArgTypes, toArgs } from '../../../_storybook/component-props';

import '../../../00-tokens/effects/yds-animate';

/**
 * Storybook Definition.
 * One story per state, plus a Playground that exposes every prop as a Control.
 */
export default {
  title: 'Molecules/Event Calendar/Event group',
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
    speaker: 'Ada Lovelace, Analytical Engine Institute',
  },
  {
    title: 'Open studio hours',
    url: '#',
    time: '6:00 p.m.',
    place: 'Online',
    category: 'Arts',
  },
];

const single = {
  event_group__weekday: 'Tue',
  event_group__date: '27',
  event_group__label: 'Tuesday, October 27',
  event_group__events: events,
};

// The parent sets width; the wrapper stands in for it.
const render = (data, width = '36rem') =>
  `<div style="padding: var(--size-spacing-5); width: ${width}; box-sizing: border-box">${eventGroupTwig(
    { ...single, ...data },
  )}</div>`;

export const Playground = (args) =>
  render({
    event_group__weekday: args.weekday,
    event_group__date: args.date,
    event_group__label: args.label,
    event_group__range: args.range,
    event_group__today: args.today,
    event_group__past: args.past,
    event_group__note: args.note,
  });

export const Upcoming = () => render({});
export const Today = () => render({ event_group__today: true });
export const Past = () =>
  render({
    event_group__weekday: 'Mon',
    event_group__date: '12',
    event_group__label: 'Monday, October 12',
    event_group__past: true,
  });
export const DateRange = () =>
  render({
    event_group__range: true,
    event_group__weekday: 'Thu–Sat',
    event_group__date: '15–17',
    event_group__label: 'Thursday, October 15 to Saturday, October 17',
    event_group__events: [events[0]],
  });
export const ContinuesFromNote = () =>
  render({
    event_group__weekday: 'Thu',
    event_group__date: '1',
    event_group__label: 'Thursday, October 1',
    event_group__note: 'Continues from Tuesday, September 29',
    event_group__events: [events[0]],
  });
export const DayTwoOfThreeNote = () =>
  render({
    event_group__weekday: 'Fri',
    event_group__date: '16',
    event_group__label: 'Friday, October 16',
    event_group__note: 'Day 2 of 3',
    event_group__events: [events[0]],
  });
export const Phone = () => render({}, '20rem');
