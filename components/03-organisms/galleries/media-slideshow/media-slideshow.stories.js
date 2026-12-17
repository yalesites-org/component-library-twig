// Twig templates.
import mediaSlideshowTwig from './yds-media-slideshow.twig';

// Data files. The slideshow takes the same items as the Gallery grid.
import mediaGridData from '../media-grid/media-grid.yml';

const items = mediaGridData.media_grid__items.filter(
  (item) => item.image__src && item.image__srcset,
);

/**
 * Storybook Definition.
 */
export default {
  title: 'Organisms/Galleries/Slideshow',
  parameters: {
    layout: 'fullscreen',
  },
  argTypes: {
    slideshowHeading: {
      name: 'Gallery heading',
      type: 'string',
    },
    current: {
      name: 'Current image (1-based)',
      control: { type: 'number', min: 1, max: items.length },
    },
  },
  args: {
    slideshowHeading: mediaGridData.media_grid__heading,
    current: 1,
  },
};

const render = ({ slideshowHeading, current }) =>
  mediaSlideshowTwig({
    media_slideshow__heading: slideshowHeading,
    media_slideshow__current: current,
    media_grid__items: items,
  });

export const FirstImage = render.bind({});
FirstImage.args = { current: 1 };

export const MiddleImage = render.bind({});
MiddleImage.args = { current: Math.ceil(items.length / 2) };

export const LastImage = render.bind({});
LastImage.args = { current: items.length };

export const Playground = render.bind({});
