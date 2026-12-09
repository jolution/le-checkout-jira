// Classic script (no ES module) so it also works in options.html opened via file://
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
      return 'Bitte Branch-Namen angeben';
    }
    if (/\s/.test(name)) {
      return 'Leerzeichen sind nicht erlaubt';
    }
    // biome-ignore lint/suspicious/noControlCharactersInRegex: git forbids control characters
    if (/[\x00-\x1f\x7f~^:?*[\\]/.test(name)) {
      return 'Nicht erlaubt: ~ ^ : ? * [ \\';
    }
    if (name.startsWith('-')) {
      return 'Darf nicht mit „-“ beginnen';
    }
    if (name === '@' || name.includes('@{')) {
      return '„@“ allein und „@{“ sind nicht erlaubt';
    }
    if (name.includes('..')) {
      return '„..“ ist nicht erlaubt';
    }
    if (name.startsWith('/') || name.endsWith('/') || name.includes('//')) {
      return 'Ungültige Verwendung von „/“';
    }
    if (name.endsWith('.')) {
      return 'Darf nicht mit „.“ enden';
    }
    if (
      name
        .split('/')
        .some((part) => part.startsWith('.') || part.endsWith('.lock'))
    ) {
      return 'Teile dürfen nicht mit „.“ beginnen oder auf „.lock“ enden';
    }
    return null;
  };

  return {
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
