// Story data for the Timeline: timeline.yml with the image flags replaced by
// rendered placeholder images, as Drupal passes them to the template.
import imageTwig from '../../01-atoms/images/image/yds-image.twig';
import imageData from '../../01-atoms/images/image/image.yml';
import timelineData from './timeline.yml';

const renderImage = () => imageTwig(imageData.responsive_images['3x2']);

export const timelineItems = timelineData.timeline__items.map((item) => ({
  ...item,
  timeline__item__image: item.timeline__item__image ? renderImage() : null,
}));

export { timelineData };
