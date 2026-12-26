import emptyMonthMessageTwig from './yds-empty-month-message.twig';
import componentProps from './empty-month-message-props.yml';
import { toArgTypes, toArgs } from '../../../_storybook/component-props';

import '../../../00-tokens/effects/yds-animate';

/**
 * Storybook Definition.
 * One story per state, plus a Playground that exposes every prop as a Control.
 */
export default {
  title: 'Molecules/Event Calendar/Empty month message',
  tags: ['!dev'],
  argTypes: toArgTypes(componentProps),
  args: toArgs(componentProps),
};

const render = (data) =>
  `<div style="padding: var(--size-spacing-5)">${emptyMonthMessageTwig(
    data,
  )}</div>`;

export const Playground = (args) =>
  render({
    empty_month_message__month: args.month,
    empty_month_message__next_label: args.nextLabel,
    empty_month_message__next_url: args.nextUrl,
  });

// Adds the link to the next event.
export const WithNextEvent = () =>
  render({
    empty_month_message__month: 'November',
    empty_month_message__next_label: 'Tuesday, December 1',
  });

// Text only.
export const NoFutureEvents = () =>
  render({ empty_month_message__month: 'November' });
