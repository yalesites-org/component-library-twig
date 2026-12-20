import timelineTwig from './yds-timeline.twig';
import componentProps from './timeline-props.yml';
import imageTwig from '../../01-atoms/images/image/yds-image.twig';
import imageData from '../../01-atoms/images/image/image.yml';
import timelineData from './timeline.yml';
import { toArgTypes, toArgs } from '../../_storybook/component-props';

import './yds-timeline';

// timeline.yml with the image flags replaced by a rendered placeholder image, as
// Drupal passes them to the template.
const timelineItems = timelineData.timeline__items.map((item) => ({
  ...item,
  timeline__item__image: item.timeline__item__image
    ? imageTwig(imageData.responsive_images['3x2'])
    : null,
}));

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
