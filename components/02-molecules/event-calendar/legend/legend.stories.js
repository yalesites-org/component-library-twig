import legendTwig from './yds-legend.twig';
import componentProps from './legend-props.yml';
import { toArgTypes, toArgs } from '../../../_storybook/component-props';

import '../../../00-tokens/effects/yds-animate';

/**
 * Storybook Definition.
 * The Legend has no states, only two displays: one story each, plus a
 * Playground that exposes every prop as a Control.
 */
export default {
  title: 'Molecules/Event Calendar/Legend',
  tags: ['!dev'],
  argTypes: toArgTypes(componentProps),
  args: toArgs(componentProps),
};

const render = (data) =>
  `<div style="padding: var(--size-spacing-5)">${legendTwig(data)}</div>`;

export const Playground = (args) => render({ legend__display: args.display });

// Full month: Today, Multi-day events, Past events are gray.
export const FullMonth = () => render({ legend__display: 'full-month' });

// Compact month with list: adds Selected day and Events that day.
export const Compact = () => render({ legend__display: 'compact' });
