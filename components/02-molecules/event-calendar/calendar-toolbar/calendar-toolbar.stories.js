import calendarToolbarTwig from './yds-calendar-toolbar.twig';
import componentProps from './calendar-toolbar-props.yml';
import { toArgTypes, toArgs } from '../../../_storybook/component-props';

import '../../../00-tokens/effects/yds-animate';

/**
 * Storybook Definition.
 * One story per state, plus a Playground that exposes every prop as a Control.
 */
export default {
  title: 'Molecules/Event Calendar/Calendar toolbar',
  tags: ['!dev'],
  argTypes: toArgTypes(componentProps),
  args: toArgs(componentProps),
};

const base = {
  calendar_toolbar__count: 22,
  calendar_toolbar__month: 'October',
};

// The parent sets width; the wrapper stands in for it.
const render = (data, width = '36rem') =>
  `<div style="padding: var(--size-spacing-5); width: ${width}; box-sizing: border-box">${calendarToolbarTwig(
    { ...base, ...data },
  )}</div>`;

export const Playground = (args) =>
  render({
    calendar_toolbar__count: args.count,
    calendar_toolbar__month: args.month,
    calendar_toolbar__past: args.past,
    calendar_toolbar__today_month: args.today_month,
    calendar_toolbar__jump_url: args.jump_url,
  });

export const OnTodaysMonth = () =>
  render({ calendar_toolbar__today_month: true });
export const OtherMonth = () => render({ calendar_toolbar__month: 'November' });
export const PastMonth = () =>
  render({
    calendar_toolbar__count: 14,
    calendar_toolbar__month: 'September',
    calendar_toolbar__past: true,
  });
export const SingleEvent = () =>
  render({ calendar_toolbar__count: 1, calendar_toolbar__month: 'November' });
export const Phone = () => render({}, '20rem');
