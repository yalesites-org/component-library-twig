import iconButtonTwig from './yds-icon-button.twig';
import componentProps from './icon-button-props.yml';
import { toArgTypes, toArgs } from '../../../_storybook/component-props';

import '../../../00-tokens/effects/yds-animate';

/**
 * Storybook Definition.
 * One story per state, plus a Playground that exposes every prop as a Control.
 */
export default {
  title: 'Atoms/Controls/Icon button',
  tags: ['!dev'],
  argTypes: toArgTypes(componentProps),
  args: toArgs(componentProps),
};

const base = {
  icon_button__label: 'Previous month',
  icon_button__icon: 'angle-left',
};

const render = (data) =>
  `<div style="padding: var(--size-spacing-5)">${iconButtonTwig({
    ...base,
    ...data,
  })}</div>`;

export const Playground = (args) =>
  render({
    icon_button__label: args.label,
    icon_button__icon: args.icon,
    icon_button__disabled: args.disabled,
    icon_button__hover: args.hover,
    icon_button__focus: args.focus,
  });

export const Default = () => render({});
export const Next = () =>
  render({
    icon_button__label: 'Next month',
    icon_button__icon: 'angle-right',
  });
export const Hover = () => render({ icon_button__hover: true });
export const Focus = () => render({ icon_button__focus: true });
export const Disabled = () => render({ icon_button__disabled: true });
