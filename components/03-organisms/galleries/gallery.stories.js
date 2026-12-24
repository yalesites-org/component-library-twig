// Twig templates.
import mediaGridTwig from './media-grid/yds-media-grid.twig';

// Data files.
import mediaGridData from './media-grid/media-grid.yml';

// JS.
import './media-grid/yds-media-grid-interactive';
import './media-grid/yds-media-grid-uncropped';

/**
 * Storybook Definition.
 */
export default {
  title: 'Organisms/Galleries',
  parameters: {
    layout: 'fullscreen',
  },
  argTypes: {
    gridHeading: {
      name: 'Gallery heading',
      type: 'string',
    },
  },
  args: {
    gridHeading: mediaGridData.media_grid__heading,
  },
};

export const ImageGrid = ({ gridHeading }) => {
  return mediaGridTwig({
    ...mediaGridData,
    media_grid__heading: gridHeading,
  });
};

export const InteractiveGrid = ({ gridHeading }) => `
  ${mediaGridTwig({
    ...mediaGridData,
    media_grid__variation: 'interactive',
    media_grid__heading: gridHeading,
  })}
  ${mediaGridTwig({
    ...mediaGridData,
    media_grid__variation: 'interactive',
    media_grid__heading: gridHeading,
  })}
`;

const layoutStory = (layout, items = mediaGridData.media_grid__items) => {
  const Story = ({ gridHeading }) =>
    mediaGridTwig({
      ...mediaGridData,
      media_grid__items: items,
      media_grid__variation: 'interactive',
      media_grid__layout: layout,
      media_grid__heading: gridHeading,
    });

  return Story;
};

// Items with an image; the fixture's "missing image" item is Grid's own case.
const withImage = mediaGridData.media_grid__items.filter(
  (item) => item.image__src,
);

// The placeholder photos are all about 3:2, which would hide a layout that
// crops. These are drawn at clearly different shapes.
const shapes = [
  [600, 900],
  [900, 600],
  [900, 400],
  [600, 600],
  [600, 800],
];
const shaped = Array.from({ length: 10 }, (_, index) => {
  const [width, height] = shapes[index % shapes.length];
  const src = `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><rect width="100%" height="100%" fill="#286dc0"/><text x="50%" y="55%" font-size="160" fill="#fff" text-anchor="middle">${
      index + 1
    }</text></svg>`,
  )}`;

  return {
    ...withImage[index % withImage.length],
    image__src: src,
    image__srcset: '',
    image__alt: `Numbered placeholder ${index + 1}`,
  };
});

export const Uncropped = layoutStory('uncropped', shaped);
export const FeaturePhotoThree = layoutStory('feature', withImage.slice(0, 3));
export const FeaturePhotoFour = layoutStory('feature', withImage.slice(0, 4));
export const FeaturePhotoFive = layoutStory('feature', withImage.slice(0, 5));
export const Logos = layoutStory('logos', shaped);
