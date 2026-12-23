import eventItemTwig from './yds-event-item.twig';
import componentProps from './event-item-props.yml';
import { toArgTypes, toArgs } from '../../../_storybook/component-props';

import '../../../00-tokens/effects/yds-animate';

/**
 * Storybook Definition.
 * One story per state, plus a Playground that exposes every prop as a Control.
 * The in-day variant is shown at the width of a Full month grid day.
 */
export default {
  title: 'Molecules/Event Calendar/Event item',
  tags: ['!dev'],
  argTypes: toArgTypes(componentProps),
  args: toArgs(componentProps),
};

const base = {
  event_item__title: 'Algebra seminar',
  event_item__url: '#',
  event_item__time: '4:15 p.m.',
  event_item__place: 'Room 215',
  event_item__category: 'Seminar',
  event_item__speaker: 'Ada Lovelace, Analytical Engine Institute',
};

// The parent sets width; the wrapper stands in for it.
const render = (data, width = '24rem') =>
  `<div style="padding: var(--size-spacing-5); width: ${width}; box-sizing: border-box">${eventItemTwig(
    { ...base, ...data },
  )}</div>`;

const inDay = { event_item__variant: 'in-day' };
const IN_DAY_WIDTH = '10rem';

export const Playground = (args) =>
  render({
    event_item__variant: args.variant,
    event_item__title: args.title,
    event_item__url: args.url,
    event_item__time: args.time,
    event_item__place: args.place,
    event_item__category: args.category,
    event_item__speaker: args.speaker,
    event_item__past: args.past,
    event_item__today: args.today,
    event_item__hover: args.hover,
    event_item__focus: args.focus,
  });

export const Upcoming = () => render({ event_item__time: 'Tue, Oct 27' });
export const UpcomingInDay = () => render(inDay, IN_DAY_WIDTH);

export const Past = () =>
  render({ event_item__time: 'Mon, Oct 12', event_item__past: true });
export const PastInDay = () =>
  render({ ...inDay, event_item__past: true }, IN_DAY_WIDTH);

export const Today = () =>
  render({ event_item__time: '4:15 p.m.', event_item__today: true });
export const TodayInDay = () =>
  render({ ...inDay, event_item__today: true }, IN_DAY_WIDTH);

export const Hover = () =>
  render({ event_item__time: 'Tue, Oct 27', event_item__hover: true });
export const HoverInDay = () =>
  render({ ...inDay, event_item__hover: true }, IN_DAY_WIDTH);

export const Focus = () =>
  render({ event_item__time: 'Tue, Oct 27', event_item__focus: true });
export const FocusInDay = () =>
  render({ ...inDay, event_item__focus: true }, IN_DAY_WIDTH);

export const NoPlace = () =>
  render({ event_item__time: '4:15 p.m.', event_item__place: '' });
export const NoPlaceInDay = () =>
  render({ ...inDay, event_item__place: '' }, IN_DAY_WIDTH);

export const NoSpeaker = () =>
  render({ event_item__time: 'Tue, Oct 27', event_item__speaker: '' });
export const NoSpeakerInDay = () =>
  render({ ...inDay, event_item__speaker: '' }, IN_DAY_WIDTH);

const longTitle =
  'Workshop in arithmetic geometry and the Langlands program, with a very long title that keeps going';
export const LongTitle = () =>
  render({ event_item__time: 'Tue, Oct 27', event_item__title: longTitle });
export const LongTitleInDay = () =>
  render({ ...inDay, event_item__title: longTitle }, IN_DAY_WIDTH);
