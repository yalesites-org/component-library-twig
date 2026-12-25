import miniCalendarTwig from './yds-mini-calendar.twig';
import componentProps from './mini-calendar-props.yml';
import { toArgTypes, toArgs } from '../../../_storybook/component-props';
import month from './mini-calendar.fixtures.mjs';

import './yds-mini-calendar';
import '../../../00-tokens/effects/yds-animate';

/**
 * Storybook Definition.
 * One story per calendar state, plus a Playground that exposes every prop as a
 * Control.
 */
export default {
  title: 'Organisms/Event Calendar/Mini calendar',
  tags: ['!dev'],
  argTypes: toArgTypes(componentProps),
  args: toArgs(componentProps),
};

// 384px is the calendar column on desktop; the parent owns the width.
const render = (data, width = '24rem') =>
  `<div style="box-sizing: content-box; width: ${width}; max-width: calc(100% - 2 * var(--size-spacing-5)); padding: var(--size-spacing-5)">${miniCalendarTwig(
    {
      mini_calendar__heading: 'October 2026',
      mini_calendar__weeks: month(),
      ...data,
    },
  )}</div>`;

export const Playground = (args) =>
  render({
    mini_calendar__heading_level: Number(args.headingLevel),
    mini_calendar__heading: args.heading,
    mini_calendar__past: args.past,
    ...(args.past && {
      mini_calendar__weeks: month({ today: 0, past: true }),
    }),
    mini_calendar__prev_disabled: args.prevDisabled,
    mini_calendar__next_disabled: args.nextDisabled,
  });

export const Default = () => render();

export const Empty = () =>
  render({ mini_calendar__weeks: month({ withEvents: false }) });

export const SelectedDay = () =>
  render({ mini_calendar__weeks: month({ selected: 28 }) });

export const SelectedToday = () =>
  render({ mini_calendar__weeks: month({ selected: 26 }) });

// Pointing at a multi-day event in the list fills its days.
export const PointedAt = () =>
  render({
    mini_calendar__weeks: month({ pointedAt: [16, 17, 18, 19] }),
  });

export const FirstMonth = () => render({ mini_calendar__prev_disabled: true });

export const LastMonth = () => render({ mini_calendar__next_disabled: true });

export const PastMonth = () =>
  render({
    mini_calendar__past: true,
    mini_calendar__weeks: month({ today: 0, past: true }),
  });

// The width of the column at 768px.
export const Tablet = () => render({}, '19.5rem');

// Under 840px of block width the calendar is full width.
export const FullWidth = () => render({}, '100%');
