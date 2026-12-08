function injectScript(file_path, tag) {
  const node = document.getElementsByTagName(tag)[0];
  const script = document.createElement('script');
  script.setAttribute('type', 'module');
  script.setAttribute('src', file_path);
  node.appendChild(script);
}

// The page script has no access to chrome.storage, so the options are handed over via a data attribute
const SETTINGS_EVENT = 'le-checkout-settings';
const publishSettings = (settings) => {
  document.documentElement.dataset.leCheckoutSettings =
    JSON.stringify(settings);
  document.dispatchEvent(new CustomEvent(SETTINGS_EVENT));
};
// biome-ignore lint/correctness/noUndeclaredVariables: Chrome extension
chrome.storage.sync.get(null).then(publishSettings);
// biome-ignore lint/correctness/noUndeclaredVariables: Chrome extension
chrome.storage.onChanged.addListener((_changes, area) => {
  if (area === 'sync') {
    // biome-ignore lint/correctness/noUndeclaredVariables: Chrome extension
    chrome.storage.sync.get(null).then(publishSettings);
  }
});

const settingsScript = document.createElement('script');
// biome-ignore lint/correctness/noUndeclaredVariables: Chrome extension
settingsScript.src = chrome.runtime.getURL('/components/settings.js');
document.body.appendChild(settingsScript);

// biome-ignore lint/correctness/noUndeclaredVariables: Chrome extension
injectScript(chrome.runtime.getURL('/components/content/content.js'), 'body');
