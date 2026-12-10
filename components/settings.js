// Classic script (no ES module): Jira pages load it via a plain <script> tag
globalThis.LeCheckoutSettings = (() => {
  const COMMAND_FORMATS = Object.freeze({
    UPDATE_AND_CHECKOUT: 'update_and_checkout',
    CHECKOUT_ONLY: 'checkout_only',
    BRANCH_NAME: 'branch_name',
  });

  const FRONTEND_DISPLAYS = Object.freeze({
    BRANCH_ONLY: 'branch_only',
    FULL_COMMAND: 'full_command',
  });

  const SHELLS = Object.freeze({
    POSIX: 'posix',
    POWERSHELL: 'powershell',
  });

  const DEFAULTS = {
    language: 'auto',
    baseBranch: 'main',
    customBaseBranch: '',
    commandFormat: COMMAND_FORMATS.UPDATE_AND_CHECKOUT,
    shell: SHELLS.POSIX,
    frontendDisplay: FRONTEND_DISPLAYS.BRANCH_ONLY,
    showEmojis: true,
    showPreview: true,
    allowCustomName: false,
    prefillTitle: false,
  };

  // Older versions stored the negated `hideEmojis`; checkboxes now always mean "feature on"
  const normalizeSettings = ({ hideEmojis, ...saved } = {}) => ({
    ...DEFAULTS,
    ...(hideEmojis === undefined ? {} : { showEmojis: !hideEmojis }),
    ...saved,
  });

  const resolveBaseBranch = ({ baseBranch, customBaseBranch }) =>
    baseBranch === 'custom'
      ? customBaseBranch || '<eigener-branch>'
      : baseBranch;

  const buildCommand = (settings, branch) => {
    if (settings.commandFormat === COMMAND_FORMATS.BRANCH_NAME) {
      return branch;
    }
    if (settings.commandFormat === COMMAND_FORMATS.CHECKOUT_ONLY) {
      return `git checkout -b ${branch}`;
    }
    const base = resolveBaseBranch(settings);
    const steps = [
      `git checkout ${base}`,
      `git pull origin ${base}`,
      `git checkout -b ${branch}`,
    ];
    // Windows PowerShell 5.1 has no `&&`; `if ($?)` keeps the stop-on-error semantics
    return settings.shell === SHELLS.POWERSHELL
      ? steps.reduce((command, step) => `${command}; if ($?) { ${step} }`)
      : steps.join(' && ');
  };

  // The selector already shows the prefix; copying still uses the full branch.
  const buildDisplay = (settings, branch) =>
    settings.frontendDisplay === FRONTEND_DISPLAYS.FULL_COMMAND
      ? buildCommand(settings, branch)
      : branch.slice(branch.indexOf('/') + 1);

  // Rules from `git check-ref-format --branch`; returns an error message or null
  const validateBranchName = (name) => {
    if (!name) {
      return 'validation.required';
    }
    if (/\s/.test(name)) {
      return 'validation.spaces';
    }
    // biome-ignore lint/suspicious/noControlCharactersInRegex: git forbids control characters
    if (/[\x00-\x1f\x7f~^:?*[\\]/.test(name)) {
      return 'validation.characters';
    }
    if (name.startsWith('-')) {
      return 'validation.leadingDash';
    }
    if (name === '@' || name.includes('@{')) {
      return 'validation.at';
    }
    if (name.includes('..')) {
      return 'validation.doubleDot';
    }
    if (name.startsWith('/') || name.endsWith('/') || name.includes('//')) {
      return 'validation.slash';
    }
    if (name.endsWith('.')) {
      return 'validation.trailingDot';
    }
    if (
      name
        .split('/')
        .some((part) => part.startsWith('.') || part.endsWith('.lock'))
    ) {
      return 'validation.component';
    }
    return null;
  };

  const LANGUAGES = Object.freeze(['de', 'en', 'fr']);
  const FALLBACK_LANGUAGE = LANGUAGES[0];

  const resolveLanguage = (choice) =>
    LANGUAGES.includes(choice)
      ? choice
      : [...(navigator.languages ?? []), navigator.language]
          .map((tag) => tag?.toLowerCase().split('-')[0])
          .find((tag) => LANGUAGES.includes(tag)) ?? FALLBACK_LANGUAGE;

  return {
    LANGUAGES,
    FALLBACK_LANGUAGE,
    resolveLanguage,
    COMMAND_FORMATS,
    FRONTEND_DISPLAYS,
    SHELLS,
    DEFAULTS,
    normalizeSettings,
    resolveBaseBranch,
    buildCommand,
    buildDisplay,
    validateBranchName,
  };
})();
