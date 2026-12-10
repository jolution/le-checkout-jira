import de from './de.json' with { type: 'json' };
import en from './en.json' with { type: 'json' };
import fr from './fr.json' with { type: 'json' };

const CATALOGS = { de, en, fr };
const LOCALIZED_ATTRIBUTES = ['aria-label', 'placeholder', 'title'];

export const translate = (lang, key) => {
  const { FALLBACK_LANGUAGE } = globalThis.LeCheckoutSettings;
  return CATALOGS[lang]?.[key] ?? CATALOGS[FALLBACK_LANGUAGE][key] ?? key;
};

export function localize(root, preference) {
  const lang = globalThis.LeCheckoutSettings.resolveLanguage(preference);
  root.lang = lang;
  for (const element of root.querySelectorAll('[data-i18n]')) {
    element.textContent = translate(lang, element.dataset.i18n);
  }
  for (const attribute of LOCALIZED_ATTRIBUTES) {
    const binding = `data-i18n-${attribute}`;
    for (const element of root.querySelectorAll(`[${binding}]`)) {
      element.setAttribute(
        attribute,
        translate(lang, element.getAttribute(binding)),
      );
    }
  }
  return lang;
}
