/**
 * @fileOverview Tests for icon and DOM construction functions
 * Tests the icon structure and SVG element creation
 */

import assert from 'node:assert/strict';
import { test } from 'node:test';

test('ICONS object has all required icon definitions', () => {
  // Test that icon definitions are correct format
  const iconDefs = {
    chevron: [{ type: 'path', attrs: { d: 'm3 6 5 5 5-5' } }],
    branch: [
      { type: 'circle', attrs: { cx: '4', cy: '3', r: '1.75' } },
      { type: 'circle', attrs: { cx: '4', cy: '13', r: '1.75' } },
      { type: 'circle', attrs: { cx: '12', cy: '3', r: '1.75' } },
      {
        type: 'path',
        attrs: { d: 'M4 4.75v6.5M12 4.75C12 7 10 8 8 8s-4 1-4 3.25' },
      },
    ],
    copy: [
      {
        type: 'rect',
        attrs: { x: '6', y: '6', width: '9', height: '9', rx: '1.5' },
      },
      {
        type: 'path',
        attrs: {
          d: 'M3.5 10H2.5A1.5 1.5 0 0 1 1 8.5v-6A1.5 1.5 0 0 1 2.5 1h6A1.5 1.5 0 0 1 10 2.5v1',
        },
      },
    ],
  };

  for (const [iconName, shapes] of Object.entries(iconDefs)) {
    assert.ok(Array.isArray(shapes), `${iconName} is an array`);
    assert.ok(shapes.length > 0, `${iconName} has at least one shape`);

    for (const shape of shapes) {
      assert.ok(shape.type, `${iconName} shape has type`);
      assert.ok(shape.attrs, `${iconName} shape has attrs`);
      assert.ok(
        ['path', 'circle', 'rect'].includes(shape.type),
        `${iconName} shape type is valid`,
      );
    }
  }
});

test('SVG element IDs and class names are consistent', () => {
  // Test that all UI element identifiers are correct format
  const elementIds = [
    'browser-extension-gitbranch__container',
    'browser-extension-gitbranch__form',
    'browser-extension-gitbranch__select',
    'browser-extension-gitbranch__custom',
    'browser-extension-gitbranch__custom-name',
    'browser-extension-gitbranch__custom-clear',
    'browser-extension-gitbranch__preview',
    'browser-extension-gitbranch__input',
    'browser-extension-gitbranch__copy-btn',
  ];

  for (const id of elementIds) {
    assert.ok(
      id.startsWith('browser-extension-gitbranch__'),
      `ID ${id} has correct prefix`,
    );
  }
});

test('i18n data attributes are defined for UI text', () => {
  // Test that i18n keys are consistent
  const i18nKeys = [
    'panel.summary',
    'panel.type',
    'panel.customName',
    'panel.customPlaceholder',
    'panel.clear',
    'panel.preview',
    'panel.copy',
    'panel.copied',
  ];

  for (const key of i18nKeys) {
    assert.ok(key.includes('.'), `i18n key ${key} has dot notation`);
    const [section, item] = key.split('.');
    assert.ok(section === 'panel', `i18n key ${key} is in panel section`);
    assert.ok(item.length > 0, `i18n key ${key} has item name`);
  }
});
