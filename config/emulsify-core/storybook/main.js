import { fileURLToPath } from 'url';
import path from 'path';

const _dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(_dirname, '../../../');

export default {
  addons: [
    '@storybook/addon-docs', // Core's default addon set doesn't compile .mdx docs pages
    '@chromatic-com/storybook', // Surfaces Chromatic visual test results in the Storybook UI
    path.resolve(_dirname, 'visreg-toggle-preset.js'),
  ],
};

export function extendConfig(config) {
  return {
    ...config,
    // Source maps push the build past Netlify's memory limit.
    viteFinal: async (viteConfig, options) => {
      const final = await config.viteFinal(viteConfig, options);
      return { ...final, build: { ...final.build, sourcemap: false } };
    },
    stories: [
      ...(config.stories || []),
      path.resolve(projectRoot, 'components/[0-9]*/**/*.mdx'),
    ],
    previewAnnotations: [
      ...(config.previewAnnotations || []),
      path.resolve(_dirname, 'preview-decorators.js'),
    ],
  };
}
