// Behavior: moves the images and opens the full-screen viewer.
import './yds-media-slideshow';

// Twig templates.
import mediaSlideshowTwig from './yds-media-slideshow.twig';

// Data files. The slideshow takes the same items as the Gallery grid.
import mediaGridData from '../media-grid/media-grid.yml';

const items = mediaGridData.media_grid__items.filter(
  (item) => item.image__src && item.image__srcset,
);

// Sample-data states for the image shown first. The select control maps each
// label to a 1-based position.
const positions = {
  'First image': 1,
  'Middle image': Math.ceil(items.length / 2),
  'Last image': items.length,
};

/**
 * Storybook Definition.
 */
export default {
  title: 'Organisms/Galleries/Slideshow',
  tags: ['!dev'],
  parameters: {
    layout: 'fullscreen',
  },
  argTypes: {
    slideshowHeading: {
      name: 'Gallery heading',
      type: 'string',
    },
    position: {
      name: 'Image shown',
      control: { type: 'select' },
      options: Object.keys(positions),
      mapping: positions,
    },
  },
  args: {
    slideshowHeading: mediaGridData.media_grid__heading,
    position: 'First image',
  },
};

export const Slideshow = ({ slideshowHeading, position }) =>
  mediaSlideshowTwig({
    media_slideshow__heading: slideshowHeading,
    media_slideshow__current: position,
    media_grid__items: items,
  });

// A fixed state for the docs page, hidden from the sidebar.
export const MiddleImage = Slideshow.bind({});
MiddleImage.args = { position: 'Middle image' };
MiddleImage.tags = ['!dev'];
