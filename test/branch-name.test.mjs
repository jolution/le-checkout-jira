import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildBranchName, slugify } from '../components/branch-name.js';
import CONFIG from '../components/config.js';

const SLUG_PATTERN = /^[a-zA-Z0-9]+([/_-][a-zA-Z0-9]+)*$/;
const BRANCH_PATTERN = new RegExp(
  `^(${Object.keys(CONFIG.BRANCH_PREFIXES).join('|')})/[A-Z][A-Z0-9_]+-[0-9]+(-[a-z0-9_]+)*$`,
);

test('should slugify titles according to the branch naming convention', () => {
  for (const [title, expected] of [
    ['Änderung', 'aenderung'],
    ['Lösung', 'loesung'],
    ['Prüfung', 'pruefung'],
    ['Straße', 'strasse'],
    ['Café', 'cafe'],
    ['Crème brûlée à la façon señor', 'creme-brulee-a-la-facon-senor'],
    ['Søren Ærø', 'soren-aero'],
    ['Œuvre', 'oeuvre'],
    ['Łódź', 'lodz'],
    ['Đorđe', 'dorde'],
    ['Þór Ðrótt', 'thor-drott'],
    ['ﬁle', 'file'],
    ['Ⅳ Release', 'iv-release'],
    ['UserLogin', 'userlogin'],
    ['Fix Login', 'fix-login'],
    ['Fix\tLogin', 'fix-login'],
    ['v1.2.0', 'v1-2-0'],
    ['UI/UX Fix', 'ui-ux-fix'],
    ['user_id', 'user_id'],
    ['Bug? Fix: 1', 'bug-fix-1'],
    ['a~b^c[d]e\\f*g@{h}', 'abcdefgh'],
    ['Fix (neu) & Test!', 'fix-neu-test'],
    ['A & B', 'a-b'],
    ['"Quoted" title', 'quoted-title'],
    ["Don't break", 'dont-break'],
    ['Fix - Login', 'fix-login'],
    ['a__b', 'a-b'],
    ['-fix-login-', 'fix-login'],
    ['_.fix./', 'fix'],
  ]) {
    assert.equal(slugify(title), expected, JSON.stringify(title));
  }
});

test('should produce slugs that match the character rules', () => {
  for (const title of ['Fix (neu) & Test!', 'Café / UI.v2', '  -x-  ']) {
    assert.match(slugify(title), SLUG_PATTERN, JSON.stringify(title));
  }
});

test('should return an empty slug when nothing valid remains', () => {
  assert.equal(slugify('!?&'), '');
  assert.equal(slugify(''), '');
});

test('should limit the slug length without a trailing separator', () => {
  const slug = slugify(`${'a'.repeat(254)} b`);
  assert.ok(slug.length <= 255);
  assert.doesNotMatch(slug, /[-_]$/);
});

test('should build branch names that follow the naming convention', () => {
  for (const prefix of Object.keys(CONFIG.BRANCH_PREFIXES)) {
    const branch = buildBranchName(prefix, 'AB2_X-12', 'Fix (neu) & Test!');
    assert.equal(branch, `${prefix}/AB2_X-12-fix-neu-test`);
    assert.match(branch, BRANCH_PATTERN);
  }
});

test('should build a branch name without description when the slug is empty', () => {
  assert.equal(buildBranchName('fix', 'TEST-1', '!?'), 'fix/TEST-1');
});
