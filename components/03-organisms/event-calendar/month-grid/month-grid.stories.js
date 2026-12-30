import monthGridTwig from './yds-month-grid.twig';
import componentProps from './month-grid-props.yml';
import { toArgTypes, toArgs } from '../../../_storybook/component-props';
import { month, workshop } from './month-grid.fixtures';

import '../../../00-tokens/effects/yds-animate';

/**
 * Storybook Definition.
 * One story per grid state, plus a Playground that exposes every prop as a
 * Control.
 */
export default {
  title: 'Organisms/Event Calendar/Month grid',
  tags: ['!dev'],
  argTypes: toArgTypes(componentProps),
  args: toArgs(componentProps),
};

const render = (data) =>
  `<div style="padding: var(--size-spacing-5)">${monthGridTwig({
    month_grid__label: 'October 2026',
    month_grid__weeks: month({ bars: { 3: [workshop] } }),
    ...data,
  })}</div>`;

export const Playground = (args) =>
  render({
    month_grid__label: args.label,
    month_grid__max_events: Number(args.maxEvents),
    month_grid__show_place: args.showPlace,
    month_grid__row_height: args.rowHeight,
  });

export const Default = () => render();

export const Empty = () =>
  render({ month_grid__weeks: month({ withEvents: false }) });

export const ExpandedDay = () => {
  const weeks = month({ bars: { 3: [workshop] } });
  weeks[2].days[2].expanded = true;
  return render({ month_grid__weeks: weeks });
};

// Pointing at a multi-day event fills its days and thickens the bar border.
export const PointedAtMultiDay = () => {
  const weeks = month({ bars: { 3: [{ ...workshop, pointed_at: true }] } });
  [3, 4, 5].forEach((column) => {
    weeks[3].days[column].pointed_at = true;
  });
  return render({ month_grid__weeks: weeks });
};

const overlapping = [
  workshop,
  {
    title: 'Conference on moduli spaces',
    date_range: 'Oct 23–25',
    label_range: 'October 23 to 25',
    url: '#',
    start: 5,
    span: 3,
  },
];

export const OverlappingMultiDay = () =>
  render({ month_grid__weeks: month({ bars: { 3: overlapping } }) });

export const MultiDayOverflow = () =>
  render({
    month_grid__max_events: 1,
    month_grid__weeks: month({ bars: { 3: overlapping } }),
  });

export const AcrossWeeks = () => {
  const retreat = {
    title: 'Department retreat',
    date_range: 'Oct 16–20',
    label_range: 'October 16 to 20',
    url: '#',
  };
  return render({
    month_grid__weeks: month({
      bars: {
        2: [{ ...retreat, start: 5, span: 3 }],
        3: [{ ...retreat, start: 1, span: 2 }],
      },
    }),
  });
};

export const NoPlace = () => render({ month_grid__show_place: false });

// The grid scrolls inside a narrow region such as a sidebar.
export const NarrowContainer = () =>
  `<div style="width: 30rem; max-width: 100%">${render()}</div>`;
