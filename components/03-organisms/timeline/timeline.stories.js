import timelineTwig from './yds-timeline.twig';
import componentProps from './timeline-props.yml';
import { timelineData, timelineItems } from './timeline-data';
import { toArgTypes, toArgs } from '../../_storybook/component-props';

import './yds-timeline';

/**
 * Storybook Definition.
 */
export default {
  title: 'Organisms/Timeline',
  tags: ['!dev'],
  parameters: {
    layout: 'fullscreen',
  },
  argTypes: toArgTypes(componentProps),
  args: {
    ...toArgs(componentProps),
    heading: timelineData.timeline__heading,
    content: timelineData.timeline__content,
  },
};

export const Timeline = ({ heading, content, layout }) => `
  <div class="wrap-for-global-theme">
    ${timelineTwig({
      timeline__heading: heading,
      timeline__content: content,
      timeline__layout: layout,
      timeline__items: timelineItems,
    })}
  </div>
`;
