/**
 * Guards the Uncropped placement: each photo spans its own height plus the gap
 * in 2px grid rows, and is placed again when a photo changes size (an image
 * loading, or the block narrowing) - YaleSites-Internal#2551.
 *
 * Run with the Node test runner:
 *   node --test components/03-organisms/galleries/media-grid/media-grid-uncropped.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
  installOnce,
  matchesOnceSelector,
} from '../../../_storybook/drupal-once.mjs';

const source = readFileSync(
  path.join(
    path.dirname(fileURLToPath(import.meta.url)),
    'yds-media-grid-uncropped.js',
  ),
  'utf8',
);

class Element {
  constructor(height = 0) {
    this.height = height;
    this.children = [];
    this.style = {};
    this.attributes = new Map();
  }

  get firstElementChild() {
    return this.children[0];
  }

  getBoundingClientRect() {
    return { height: this.height };
  }

  getAttribute(name) {
    return this.attributes.get(name) ?? null;
  }

  setAttribute(name, value) {
    this.attributes.set(name, value);
  }

  removeAttribute(name) {
    this.attributes.delete(name);
  }

  hasAttribute(name) {
    return this.attributes.has(name);
  }

  matches(selector) {
    return matchesOnceSelector(selector, this);
  }
}

const setUp = (heights) => {
  const list = new Element();
  list.children = heights.map((height) => {
    const item = new Element();
    item.children = [new Element(height)];
    return item;
  });

  const observers = [];
  function ResizeObserver(callback) {
    const observed = [];
    const observer = {
      callback,
      observed,
      observe: (element) => observed.push(element),
    };
    observers.push(observer);
    return observer;
  }

  const document = {
    documentElement: new Element(),
    querySelectorAll: () => [],
  };
  const sandbox = vm.createContext({
    Drupal: { behaviors: {} },
    document,
    Element,
    ResizeObserver,
    requestAnimationFrame: (callback) => callback(),
    getComputedStyle: () => ({ columnGap: '24px' }),
  });
  installOnce(sandbox);
  vm.runInContext(source, sandbox);

  const context = new Element();
  context.querySelectorAll = (selector) =>
    selector.includes('[data-media-grid-layout="uncropped"] .media-grid__items')
      ? [list]
      : [];
  const attach = () =>
    sandbox.Drupal.behaviors.mediaGridUncropped.attach(context);
  attach();

  const resize = () => observers.forEach((observer) => observer.callback([]));
  const spans = () => list.children.map((item) => item.style.gridRowEnd);

  return { list, observers, attach, resize, spans };
};

test('each photo spans its height plus the gap', () => {
  const grid = setUp([200, 450.4]);
  grid.resize();

  assert.deepEqual(grid.spans(), ['span 112', 'span 237']);
  assert.ok(grid.list.hasAttribute('data-media-grid-placed'));
});

test('a photo that changes size is placed again', () => {
  const grid = setUp([0, 100]);
  grid.resize();
  grid.list.children[0].firstElementChild.height = 300;
  grid.resize();

  assert.deepEqual(grid.spans(), ['span 162', 'span 62']);
});

test('every photo is watched, and a second attach adds no watcher', () => {
  const grid = setUp([100, 100, 100]);
  grid.attach();

  assert.equal(grid.observers.length, 1);
  assert.deepEqual(
    grid.observers[0].observed,
    grid.list.children.map((item) => item.firstElementChild),
  );
});
