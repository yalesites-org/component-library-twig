import monthHeaderTwig from './yds-month-header.twig';
import componentProps from './month-header-props.yml';
import { toArgTypes, toArgs } from '../../../_storybook/component-props';

import '../../../00-tokens/effects/yds-animate';

/**
 * Storybook Definition.
 * One story per state, plus a Playground that exposes every prop as a Control.
 */
export default {
  title: 'Molecules/Event Calendar/Month header',
  tags: ['!dev'],
  argTypes: toArgTypes(componentProps),
  args: toArgs(componentProps),
};

const base = { month_header__heading: 'October 2026' };

// The parent sets width; the wrapper stands in for it.
const render = (data, width = '36rem') =>
  `<div style="padding: var(--size-spacing-5); width: ${width}; box-sizing: border-box">${monthHeaderTwig(
    { ...base, ...data },
  )}</div>`;

export const Playground = (args) =>
  render({
    month_header__heading: args.heading,
    month_header__past: args.past,
    month_header__prev_disabled: args.prev_disabled,
    month_header__next_disabled: args.next_disabled,
    month_header__prev_hover: args.prev_hover,
    month_header__next_focus: args.next_focus,
  });

export const Current = () => render({});
export const PastMonth = () =>
  render({ month_header__heading: 'September 2026', month_header__past: true });
export const FirstMonth = () =>
  render({
    month_header__heading: 'September 2026',
    month_header__past: true,
    month_header__prev_disabled: true,
  });
export const LastMonth = () =>
  render({
    month_header__heading: 'October 2027',
    month_header__next_disabled: true,
  });
export const Phone = () => render({}, '20rem');
