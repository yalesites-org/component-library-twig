import resultsBarTwig from './yds-results-bar.twig';
import componentProps from './results-bar-props.yml';
import { toArgTypes, toArgs } from '../../../_storybook/component-props';

import '../../../00-tokens/effects/yds-animate';

/**
 * Storybook Definition.
 * One story per state, plus a Playground that exposes every prop as a Control.
 */
export default {
  title: 'Molecules/Event Calendar/Results bar',
  tags: ['!dev'],
  argTypes: toArgTypes(componentProps),
  args: toArgs(componentProps),
};

const render = (data) =>
  `<div style="padding: var(--size-spacing-5)">${resultsBarTwig({
    results_bar__filters: ['From October 2026 on'],
    ...data,
  })}</div>`;

export const Playground = (args) =>
  render({
    results_bar__count: args.count,
    results_bar__query: args.query,
    results_bar__clear_url: args.clearUrl,
  });

// One match reads in the singular.
export const OneMatch = () =>
  render({ results_bar__count: 1, results_bar__query: 'lecture' });

export const ManyMatches = () =>
  render({ results_bar__count: 3, results_bar__query: 'lecture' });

export const NoMatches = () =>
  render({ results_bar__count: 0, results_bar__query: 'lecture' });
