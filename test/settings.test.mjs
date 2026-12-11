import assert from 'node:assert/strict';
import { test } from 'node:test';
import de from '../components/locales/de.json' with { type: 'json' };
import en from '../components/locales/en.json' with { type: 'json' };
import fr from '../components/locales/fr.json' with { type: 'json' };
import {
  COMMAND_FORMATS,
  DEFAULTS,
  FRONTEND_DISPLAYS,
  SHELLS,
  buildCommand,
  buildDisplay,
  normalizeSettings,
  validateBranchName,
} from '../components/settings.js';

const BRANCH = 'feature/JOL-41-design-cards';

test('should define the same translation keys in every locale', () => {
  const keys = Object.keys(de).sort();
  assert.deepEqual(Object.keys(en).sort(), keys);
  assert.deepEqual(Object.keys(fr).sort(), keys);
});

test('should build an update_and_checkout command using the base branch', () => {
  assert.equal(
    buildCommand({ ...DEFAULTS, baseBranch: 'develop' }, BRANCH),
    `git checkout develop && git pull origin develop && git checkout -b ${BRANCH}`,
  );
});

test('should build a command using a custom base branch', () => {
  assert.equal(
    buildCommand(
      { ...DEFAULTS, baseBranch: 'custom', customBaseBranch: 'release/v2' },
      BRANCH,
    ),
    `git checkout release/v2 && git pull origin release/v2 && git checkout -b ${BRANCH}`,
  );
});

test('should build a Windows PowerShell command that stops on errors', () => {
  assert.equal(
    buildCommand(
      { ...DEFAULTS, baseBranch: 'develop', shell: SHELLS.POWERSHELL },
      BRANCH,
    ),
    `git checkout develop; if ($?) { git pull origin develop }; if ($?) { git checkout -b ${BRANCH} }`,
  );
});

test('should build checkout_only and branch_name commands', () => {
  assert.equal(
    buildCommand(
      { ...DEFAULTS, commandFormat: COMMAND_FORMATS.CHECKOUT_ONLY },
      BRANCH,
    ),
    `git checkout -b ${BRANCH}`,
  );
  assert.equal(
    buildCommand(
      { ...DEFAULTS, commandFormat: COMMAND_FORMATS.BRANCH_NAME },
      BRANCH,
    ),
    BRANCH,
  );
});

test('should accept valid branch names', () => {
  for (const name of ['main', 'release/v2', 'ok_1-2/x.y']) {
    assert.equal(validateBranchName(name), null, name);
  }
});

test('should reject invalid branch names', () => {
  for (const name of [
    '',
    'a b',
    'a~b',
    'a:b',
    '-a',
    '@',
    'a@{b',
    'a..b',
    '/a',
    'a/',
    'a//b',
    'a.',
    'a/.b',
    'a.lock',
  ]) {
    assert.notEqual(validateBranchName(name), null, JSON.stringify(name));
  }
});

test('should omit the prefix in the branch preview but keep it in the command', () => {
  assert.equal(buildDisplay(DEFAULTS, BRANCH), 'JOL-41-design-cards');
  assert.equal(
    buildDisplay(
      {
        ...DEFAULTS,
        frontendDisplay: FRONTEND_DISPLAYS.FULL_COMMAND,
        commandFormat: COMMAND_FORMATS.CHECKOUT_ONLY,
      },
      BRANCH,
    ),
    `git checkout -b ${BRANCH}`,
  );
});

test('should migrate the old negated hideEmojis setting', () => {
  assert.equal(normalizeSettings({ hideEmojis: true }).showEmojis, false);
  assert.equal(normalizeSettings({ hideEmojis: false }).showEmojis, true);
  assert.equal('hideEmojis' in normalizeSettings({ hideEmojis: true }), false);
  assert.equal(
    normalizeSettings({ hideEmojis: true, showEmojis: true }).showEmojis,
    true,
  );
  assert.deepEqual(normalizeSettings(), DEFAULTS);
});

test('should fall back to the default base branch when the custom one is empty', () => {
  const settings = normalizeSettings({
    baseBranch: 'custom',
    customBaseBranch: '',
  });
  assert.equal(settings.baseBranch, DEFAULTS.baseBranch);
  assert.equal(
    buildCommand(settings, BRANCH),
    `git checkout main && git pull origin main && git checkout -b ${BRANCH}`,
  );
  assert.equal(
    normalizeSettings({ baseBranch: 'custom', customBaseBranch: 'develop' })
      .baseBranch,
    'custom',
  );
});
