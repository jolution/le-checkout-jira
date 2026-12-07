function injectScript(file_path, tag) {
  const node = document.getElementsByTagName(tag)[0];
  const script = document.createElement('script');
  script.setAttribute('type', 'module');
  script.setAttribute('src', file_path);
  node.appendChild(script);
}

/*
function injectStyle(file_path, tag) {
  var node = document.getElementsByTagName(tag)[0];
  var style = document.createElement('style');
  style.setAttribute('type', 'text/css');
  style.setAttribute('src', file_path);
  node.appendChild(style);
}*/

function injectStyleRel(file_path, tag) {
  const node = document.getElementsByTagName(tag)[0];
  const style = document.createElement('link');
  style.setAttribute('rel', 'stylesheet');
  style.setAttribute('type', 'text/css');
  style.setAttribute('href', file_path);
  node.appendChild(style);
}

// injectScript(chrome.extension.getURL('content.js'), 'body');
injectStyleRel(
  // biome-ignore lint/correctness/noUndeclaredVariables: Chrome extension
  chrome.runtime.getURL('/components/content/content.css'),
  'head',
);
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

// run a script that has access to information on the current tab
// Source: https://developer.chrome.com/docs/extensions/mv3/intro/mv3-migration/
// chrome.scripting.executeScript({file: 'content.js'});
/*
chrome.tabs.insertCSS(null, {
file: "content.css"
});*/
