/**
 * Guards the visreg stories that show listing filter keyboard focus in a dark
 * section (YaleSites-Internal#2346).
 *
 * Focus rings broke twice in dark sections (white on white) and no visual
 * test noticed, because every filter story was in a light section with
 * nothing focused (#2194, #2331). These checks make sure the stories that
 * catch the next one stay dark, stay focused, and stay in the visreg run.
 *
 * The story file imports `.twig` and `.yml`, which do not load outside Vite,
 * so the stories are checked as source text. The template is rendered through
 * the same Twig.js setup Storybook uses.
 *
 *   node --test components/01-atoms/forms/views-filter-dark-focus.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import Twig from 'twig';
import { setupTwig, namespaces } from '../../_storybook/setup-twig.mjs';

const dir = path.dirname(fileURLToPath(import.meta.url));
const source = readFileSync(path.join(dir, 'forms.visreg.stories.js'), 'utf8');

setupTwig(Twig);
const template = Twig.twig({
  path: path.join(dir, 'views-filter/_yds-views-filter-form.twig'),
  namespaces,
  async: false,
  rethrow: true,
});

/** Source of one story: from its export to the next export or EOF. */
const story = (name) => {
  const start = source.indexOf(`export const ${name} =`);
  assert.ok(start >= 0, `expected a story named ${name}`);
  const next = source.indexOf('\nexport const ', start + 1);
  return source.slice(start, next < 0 ? undefined : next);
};

const stories = {
  ViewsFiltersDarkSectionSearchFocus: '.chosen-search-input',
  ViewsFiltersDarkSectionChipFocus: '.search-choice-close',
};

test('the file stays in the visreg run with snapshots on', () => {
  assert.match(source, /^\s*tags: \['visreg'\],$/m);
  assert.match(source, /chromatic: \{ disableSnapshot: false \}/);
});

Object.entries(stories).forEach(([name, target]) => {
  test(`${name} renders in a dark section (theme One)`, () => {
    assert.match(story(name), /createSectionWrapper\(\s*'one',/);
  });

  test(`${name} focuses ${target} before the snapshot`, () => {
    const play = source.match(
      new RegExp(
        `^${name}\\.play = focusInStory\\(\\s*'([^']+)',?\\s*\\);`,
        'm',
      ),
    );
    assert.ok(play, `${name} has no play function, so nothing is focused`);
    assert.ok(play[1].endsWith(target), `${name} focuses ${play[1]}`);
  });
});

test('the open story focuses the search field of the open filter', () => {
  const src = story('ViewsFiltersDarkSectionSearchFocus');
  assert.match(src, /category\(\{ open: true \}\)/);
  assert.match(source, /'#dark-search-category \+ \.chosen-container/);
});

test('the chip story also shows a highlighted chip', () => {
  assert.match(story('ViewsFiltersDarkSectionChipFocus'), /focus_chip: 1/);
});

const render = (field) =>
  template.render({
    id: 't',
    search: '',
    fields: [
      {
        id: 'a',
        label: 'Audience',
        options: ['Faculty', 'Staff', 'Students'],
        selected: ['Faculty', 'Staff'],
        ...field,
      },
    ],
  });
const chips = (html) =>
  [...html.matchAll(/<li class="(search-choice[^"]*)"><span>([^<]+)</g)].map(
    (m) => [m[2], m[1].split(' ').includes('search-choice-focus')],
  );

test('focus_chip highlights only the chip at that index', () => {
  assert.deepEqual(chips(render({ focus_chip: 1 })), [
    ['Faculty', false],
    ['Staff', true],
  ]);
  assert.deepEqual(chips(render({ focus_chip: 0 })), [
    ['Faculty', true],
    ['Staff', false],
  ]);
});

test('without focus_chip no chip is highlighted', () => {
  assert.deepEqual(chips(render({})), [
    ['Faculty', false],
    ['Staff', false],
  ]);
});
