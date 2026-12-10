import { localize, translate } from '../locales/i18n.js';

const {
  COMMAND_FORMATS,
  FRONTEND_DISPLAYS,
  DEFAULTS,
  FALLBACK_LANGUAGE,
  normalizeSettings,
  validateBranchName,
} = globalThis.LeCheckoutSettings;

const form = document.getElementById('optionsForm');
const saveLabel = document.getElementById('saveLabel');
const customError = document.getElementById('customBaseBranchError');

const storage = globalThis.chrome?.storage?.sync;
const language = document.getElementById('language');
let lang = FALLBACK_LANGUAGE;
const applyLanguage = () => {
  lang = localize(document.documentElement, language.value);
};
language.addEventListener('change', () => {
  applyLanguage();
  render();
});

const readForm = () => ({
  language: language.value,
  baseBranch: form.baseBranch.value,
  customBaseBranch: form.customBaseBranch.value.trim(),
  commandFormat: form.commandFormat.value || DEFAULTS.commandFormat,
  shell: form.shell.value || DEFAULTS.shell,
  frontendDisplay: form.branchOnly.checked
    ? FRONTEND_DISPLAYS.BRANCH_ONLY
    : FRONTEND_DISPLAYS.FULL_COMMAND,
  showEmojis: form.showEmojis.checked,
  showPreview: form.showPreview.checked,
  allowCustomName: form.allowCustomName.checked,
  prefillTitle: form.prefillTitle.checked,
});

const writeForm = (settings) => {
  language.value = settings.language;
  if (!language.value) {
    language.value = DEFAULTS.language;
  }
  applyLanguage();
  const isKnownBranch = [...form.baseBranch.options].some(
    (option) => option.value === settings.baseBranch,
  );
  form.baseBranch.value = isKnownBranch ? settings.baseBranch : 'custom';
  form.customBaseBranch.value = isKnownBranch
    ? settings.customBaseBranch
    : settings.baseBranch;
  form.commandFormat.value = settings.commandFormat;
  form.shell.value = settings.shell;
  form.branchOnly.checked =
    settings.frontendDisplay !== FRONTEND_DISPLAYS.FULL_COMMAND;
  form.showEmojis.checked = settings.showEmojis;
  form.showPreview.checked = settings.showPreview;
  form.allowCustomName.checked = settings.allowCustomName;
  form.prefillTitle.checked = settings.prefillTitle;
  render();
};

const showBranchError = (message) => {
  customError.textContent = message ? translate(lang, message) : '';
  customError.hidden = !message;
  if (message) {
    form.customBaseBranch.setAttribute('aria-invalid', 'true');
  } else {
    form.customBaseBranch.removeAttribute('aria-invalid');
  }
};

function render() {
  const settings = readForm();
  const isCustom = settings.baseBranch === 'custom';
  // Empty input only counts as an error after a save attempt
  const error = isCustom ? validateBranchName(settings.customBaseBranch) : null;
  showBranchError(settings.customBaseBranch || !error ? error : null);
  form.customBaseBranch.hidden = !isCustom;
  form.customBaseBranch.disabled = !isCustom;
  form.customBaseBranch.required = isCustom;
  form.prefillTitle.disabled = !settings.allowCustomName;
  document.getElementById('shellOption').hidden =
    settings.commandFormat !== COMMAND_FORMATS.UPDATE_AND_CHECKOUT;
  // Display option has no effect without preview or when only the branch is copied anyway
  document.getElementById('branchOnlyOption').hidden =
    !settings.showPreview ||
    settings.commandFormat === COMMAND_FORMATS.BRANCH_NAME;
}

const showSaved = () => {
  saveLabel.textContent = translate(lang, 'options.saved');
  clearTimeout(showSaved.timer);
  showSaved.timer = setTimeout(() => {
    saveLabel.textContent = translate(lang, 'options.save');
  }, 2000);
};

form.addEventListener('input', render);
form.addEventListener('change', render);

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  const settings = readForm();
  const error =
    settings.baseBranch === 'custom'
      ? validateBranchName(settings.customBaseBranch)
      : null;
  if (error) {
    showBranchError(error);
    form.customBaseBranch.closest('details').open = true;
    form.customBaseBranch.focus();
    return;
  }
  try {
    if (!storage) {
      throw new Error('Einstellungsspeicher nicht verfügbar');
    }
    await storage.set(settings);
  } catch (error) {
    console.error('Einstellungen konnten nicht gespeichert werden:', error);
    saveLabel.textContent = translate(lang, 'options.saveFailed');
    return;
  }

  await closeOptionsPage(showSaved);
});

async function closeOptionsPage(onError) {
  try {
    const tab = await globalThis.chrome?.tabs?.getCurrent();
    if (tab?.id !== undefined) {
      await globalThis.chrome.tabs.remove(tab.id);
    } else {
      window.close();
    }
  } catch (error) {
    console.error('Optionsseite konnte nicht geschlossen werden:', error);
    onError?.();
  }
}

document.getElementById('resetBtn').addEventListener('click', async () => {
  writeForm(DEFAULTS);
  try {
    await storage?.set(DEFAULTS);
  } catch (error) {
    console.error('Einstellungen konnten nicht zurückgesetzt werden:', error);
    return;
  }
  await closeOptionsPage();
});

writeForm(DEFAULTS);
storage?.get(null).then((saved) => writeForm(normalizeSettings(saved)));
