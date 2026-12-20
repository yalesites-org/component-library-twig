import noResultsPanelTwig from './yds-no-results-panel.twig';
import componentProps from './no-results-panel-props.yml';
import { toArgTypes, toArgs } from '../../../_storybook/component-props';

import '../../../00-tokens/effects/yds-animate';

/**
 * Storybook Definition.
 * One state, plus a Playground that exposes every prop as a Control.
 */
export default {
  title: 'Molecules/Event Calendar/No-results panel',
  tags: ['!dev'],
  argTypes: toArgTypes(componentProps),
  args: toArgs(componentProps),
};

const render = (data) =>
  `<div style="padding: var(--size-spacing-5)">${noResultsPanelTwig(
    data,
  )}</div>`;

export const Playground = (args) =>
  render({
    no_results_panel__month: args.month,
    no_results_panel__heading_level: Number(args.headingLevel),
    no_results_panel__clear_url: args.clearUrl,
  });

export const Default = () => render({ no_results_panel__month: 'October' });
