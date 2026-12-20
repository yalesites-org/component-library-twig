import timelineEventTwig from './yds-timeline-event.twig';
import timelineEventData from './timeline-event.yml';
import componentProps from './timeline-event-props.yml';
import { toArgTypes, toArgs } from '../../_storybook/component-props';

export default {
  title: 'Molecules/Timeline Event',
  tags: ['!dev'],
  argTypes: toArgTypes(componentProps),
  args: {
    ...toArgs(componentProps),
    content: timelineEventData.timeline_event__content,
  },
};

export const TimelineEvent = ({ date, heading, content, collapsible }) => `
  <ol class="timeline__list">
    ${timelineEventTwig({
      timeline_event__date: date,
      timeline_event__heading: heading,
      timeline_event__content: content,
      timeline_event__collapsible: collapsible,
    })}
  </ol>
`;
