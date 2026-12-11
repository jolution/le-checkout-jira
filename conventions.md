# Konventionen – LeCheckout for Jira

> Verbindliche Entwicklungsstandards. Architektur, Datenflüsse und bekannte Schulden stehen in [architecture.md](./architecture.md) und werden hier nicht wiederholt. Visuelle Tokens: [DESIGN.md](./DESIGN.md).
>
> Kennzeichnung: **[Ist]** = durch Code/Tooling belegt und einzuhalten. **[Empfohlen]** = noch nicht konsequent umgesetzt; gilt für neuen Code.

## 1. Sprache und Laufzeit

- **[Ist] Reines JavaScript (ES2022+, ES-Module), kein TypeScript, kein Bundler.** Was in `components/` steht, wird 1:1 ausgeliefert. Kein Syntax-Feature verwenden, das die aktuelle Chrome- und Firefox-Version nicht nativ beherrscht (`.browserslistrc`: jeweils letzte Version).
- **[Ist] Keine Runtime-Dependencies.** `package.json` enthält ausschließlich `devDependencies`. Neue Laufzeitbibliotheken würden einen Build-Schritt erfordern und sind eine Architekturentscheidung (ADR erforderlich).
- **TypeScript:** Es gibt keine `.ts`-Dateien, keine `tsconfig.json` und kein `typescript`-Paket. Typ-Informationen werden punktuell über **JSDoc** transportiert (z. B. `@returns` an `mountPanel` in `content.js`).
  - **[Empfohlen]** Für neue/öffentliche Funktionen JSDoc-Typen angeben. Eine Einführung von `// @ts-check` bzw. `jsconfig.json` mit `checkJs` wäre der nicht-invasive Weg zu Typprüfung ohne Build – erst nach Team-Entscheidung.
- Node-Version: `.nvmrc` = `lts/*`.

## 2. Kontextregeln (wo darf welcher Code stehen)

| Regel | Beispiel |
|---|---|
| **[Ist]** `chrome.*`-APIs nur in `inject.js` und `options/`. Code in `content/content.js`, `content/utils.js`, `config.js`, `locales/i18n.js` läuft in der Jira-Seite und hat **keinen** Zugriff darauf. | Settings kommen in `content.js` ausschließlich über `getSettings()`. |
| **[Ist]** DOM-freie Fachlogik gehört in `settings.js` und muss dort ohne Browser lauffähig sein (Node-Tests importieren die Datei direkt). Einzige erlaubte Browser-Globale dort: `navigator` (in `resolveLanguage`). | `buildCommand`, `validateBranchName`. |
| **[Ist]** Alle Dateien unter `components/` (außer dem Content Script `inject.js`) sind ES-Module mit benannten Exporten; Abhängigkeiten nur per `import`, keine Globals auf `window`/`globalThis`. Keine klassischen Scripts in die Jira-Seite injizieren – sie würden im Zeichensatz der Seite dekodiert und hätten keine garantierte Ladereihenfolge. | `import { buildCommand } from '../settings.js';` |
| **[Ist]** Neue reine Logik, die nur die Jira-Seite (bzw. nur ein Kontext) braucht, als **eigenes ES-Modul** mit benannten Exporten unter `components/` anlegen, per `import` nutzen, in `web_accessible_resources` eintragen und mit eigener `test/<modul>.test.mjs` testen. `settings.js` ist nur für Code, den Optionsseite **und** Jira-Seite teilen. | `branch-name.js` ↔ `test/branch-name.test.mjs`. |
| **[Ist]** Jede Datei, die die Jira-Seite laden muss, in `manifest.json` → `web_accessible_resources` eintragen. | Neues Modul unter `content/` ohne WAR-Eintrag lädt nicht. |
| **[Ist]** Neue Settings: Default in `DEFAULTS`, Formularfeld in `options.html`, `readForm`/`writeForm` in `options.js`, Reaktion im `le-checkout-settings`-Listener in `content.js`, Labels in allen drei Locales. | Siehe `showPreview`. |
| **[Ist]** Schema-Änderungen sind abwärtskompatibel über `normalizeSettings` zu migrieren; gespeicherte Altdaten dürfen nie zu Fehlern führen. | `hideEmojis` → `showEmojis`. |
| **[Ist]** Keine Funktionen oder Daten auf `window` der Jira-Seite legen; Hilfsfunktionen bleiben lokal im Modul. Abgesichert durch den Browser-Test „should not leak panel functions onto the Jira window“. | `const getBranchName = …` statt `window.getBranchName = …`. |

## 3. Formatierung und Linting

Quelle der Wahrheit ist `biome.json` (Biome **1.8.3**, exakt gepinnt) und `.editorconfig`:

- 2 Spaces, LF, UTF-8, `lineWidth` 80, Semikolons immer, **Single Quotes**, Trailing Commas `all`, Arrow-Parens immer.
- Linter mit `recommended: false` und expliziter Regelliste. Relevante harte Regeln: `useBlockStatements` (keine `if` ohne `{}`), `useConst`, `noUndeclaredVariables`, `noDoubleEquals` (warn), `noVar` (warn), `useAwait` (warn), `noControlCharactersInRegex`.
- **[Ist] `biome-ignore` nur mit konkreter Begründung**, z. B. `…noUndeclaredVariables: Chrome extension` (`inject.js`), `…noUndeclaredVariables: Jira page global` (`content.js`).
- CSS: Stylelint mit `stylelint-config-standard`; ID-Selektoren sind ausdrücklich erlaubt (`selector-id-pattern: ".*"`).
- Hinweis: `content.css` ist mit 4 Spaces eingerückt, `options.css` mit 2 (wie `.editorconfig`). **[Empfohlen]** 2 Spaces für neue CSS-Dateien.
- Commits: Conventional Commits (`commitlint` + `@commitlint/config-conventional`), Grundlage für `semantic-release`. Beobachtete Typen: `feat`, `fix`, `refactor`, `docs`, `test`, `chore`, `style`.
- Kein direkter Commit auf `main` (lokaler Hook `.lefthook-local/pre-commit/branch-protection`); Änderungen über Pull Requests.

Befehle: `npm run check` (Biome), `npm run lint` (Stylelint + Biome + `web-ext lint`), `npm run lint:fix`.

## 4. Namenskonventionen

| Element | Konvention | Beispiele |
|---|---|---|
| Dateien | lowercase, ein Wort bzw. Kontext-Ordner | `settings.js`, `content/utils.js`, `options/vars.css` |
| Testdateien | `<thema>.<art>.mjs` mit Art `test` (Node), `browser` (Playwright), `e2e` (Release-ZIP) | `settings.test.mjs`, `emoji.browser.mjs`, `extension.e2e.mjs` |
| Funktionen | camelCase, Verb zuerst | `buildCommand`, `validateBranchName`, `resolveLanguage` |
| Modulkonstanten / Enums | `UPPER_SNAKE_CASE`, Enums via `Object.freeze` | `COMMAND_FORMATS`, `FRONTEND_DISPLAYS`, `JIRA_SELECTORS` |
| Persistierte Enum-Werte | `snake_case`-Strings (Teil des Storage-Formats, **nicht umbenennen**) | `'update_and_checkout'`, `'branch_only'` |
| Settings-Keys | camelCase | `allowCustomName`, `customBaseBranch` |
| i18n-Keys | `<bereich>.<camelCaseName>`; Bereiche `options`, `panel`, `validation` | `panel.copy`, `validation.doubleDot` |
| DOM-IDs im Jira-Panel | BEM-artig mit Präfix `browser-extension-gitbranch__` | `#browser-extension-gitbranch__copy-btn` |
| CSS-Klassen im Jira-Panel | Präfix `le-checkout-` | `.le-checkout-grid`, `.le-checkout-copy-done` |
| Zustandsklassen | `is-<zustand>` | `.is-copied` |
| Events / Data-Attribute | kebab-case mit Präfix `le-checkout` | Event `le-checkout-settings`, `data-le-checkout-settings` |
| CSS Custom Properties (Panel) | `--le-checkout-*`, gefüttert aus Atlassian `--ds-*` mit Fallback | `--le-checkout-brand: var(--ds-background-brand-bold, #0052cc)` |
| Design-Tokens (Optionsseite) | semantisch, ohne Präfix, in `vars.css` | `--primary`, `--surface-low`, `--space-md` |

Pflicht: Alles, was in die Jira-Seite gelangt (IDs, Klassen, Events, Attribute, Custom Properties), **muss** eines der Präfixe tragen, um Kollisionen mit Jira zu vermeiden. Die zwei historisch gewachsenen Präfixe (`browser-extension-gitbranch__` für IDs, `le-checkout-` für alles andere) sind beizubehalten, bis sie gesammelt migriert werden – nicht mischen.

## 5. Code-Stil

- **[Ist]** Arrow-Functions für lokale Helfer (`const whenLoaded = (callback) => …`), `function`-Deklarationen für exportierte Modulfunktionen (`export function localize`). Beides vorhanden; neue Exporte analog.
- **[Ist]** Nullsichere Zugriffe auf Jira-DOM und optionale APIs: `?.` und `??` (`document.querySelector(…)?.textContent.trim()`, `fields?.summary`). Jira-Markup ist nicht unter unserer Kontrolle – jeder Selektor kann `null` liefern.
- **[Ist]** Unveränderliche Daten bevorzugen: Spread statt Mutation (`{ ...DEFAULTS, ...saved }`), `Object.freeze` für Enums.
- **[Ist]** Kommentare erklären das *Warum*, nicht das *Was* – gute Beispiele: `// Windows PowerShell 5.1 has no \`&&\`…`, `// The sidebar renders later than the header…`. Kommentare auf **Englisch**.
- **[Ist]** Bewusst behaltene Platzhalter/TODOs mit `// Intentionally kept: …` markieren, damit sie nicht als toter Code entfernt werden (Beispiel: Log-Level-Block in `config.js`). Sonst gilt: kein auskommentierter Code.
- **[Empfohlen]** Log- und Fehlermeldungen einheitlich auf Englisch (aktuell noch deutsch in `options.js`, z. B. `'Einstellungen konnten nicht gespeichert werden:'`). Nutzer-sichtbare Texte ausschließlich über i18n.
- **[Ist]** Jira-Selektoren nur in `CONFIG.JIRA_SELECTORS`, REST-Pfade und -Felder nur in `CONFIG.JIRA_API`; nie als String-Literal in `content.js`.
- **[Ist]** Negierte Plattform-Checks über benannte Funktionen (`isJiraOnPremise()` statt `!isJiraCloud()`).
- **[Ist]** `content.js` besteht aus Modul-Funktionen mit je einer Verantwortung (siehe architecture.md §4.3); der Boot-Callback ruft sie nur auf. Neue Panel-Logik in `mountPanel` bzw. als eigene Funktion, reine Logik als eigenes Modul.

## 6. UI- und DOM-Konventionen

- **Lokalisierung deklarativ:** Texte nie direkt in JS setzen, sondern `data-i18n="key"` bzw. `data-i18n-aria-label|placeholder|title` und anschließend `localize(root, language)`. Bei dynamisch erzeugten Texten `translate(lang, key)`.
- **Neue i18n-Keys immer in `de.json`, `en.json` und `fr.json`** – der Unit-Test `should define the same translation keys in every locale` schlägt sonst fehl. `de` ist Fallback-Sprache.
- **HTML-Erzeugung:** Templates mit `insertAdjacentHTML` enthalten ausschließlich eigene Konstanten (Icons, Präfixe, i18n-Keys). **Externe** Werte (Jira-Titel, Nutzereingabe) werden nie interpoliert, sondern nach dem Rendern per DOM-Property (`value`, `textContent`) gesetzt. Es gibt bewusst kein `escapeHtml`.
- **Elementzugriff im Panel** nur über den eigenen Container (`container.querySelector`), nicht über `document.getElementById` – sonst greift ein zweites Panel (Re-Mount) auf fremde Elemente zu.
- **Document-Listener** aus dem Panel mit `AbortController`-`signal` registrieren, damit `unmount` sie entfernt.
- **Barrierefreiheit:** Jedes Bedienelement ohne sichtbares Label erhält ein lokalisiertes `aria-label`; dekorative SVGs `aria-hidden="true"`; Statusmeldungen `aria-live="polite"` (`#saveLabel`); Validierungsfehler über `aria-invalid` + `aria-describedby` + `role="alert"` (`#customBaseBranchError`).
- **Sichtbarkeit** über das `hidden`-Attribut steuern, nicht über Inline-Styles.
- **Panel-Styles** ausschließlich über `content.css` (per Manifest injiziert), immer unter `#browser-extension-gitbranch__container` gescoped; Farben aus Atlassian-`--ds-*`-Tokens mit Fallback, Dark Mode über `html[data-color-mode="dark"]`; responsives Verhalten über Container Queries (`@container (width < 27rem)`), da die Breite der Jira-Spalte und nicht des Viewports zählt.
- **Layout:** Grid/Flex; kein `!important` (aktuell 0 Vorkommen). `position` nur, wenn unvermeidbar (einzige Ausnahme: `.le-checkout-copy-buffer` als unsichtbarer Clipboard-Puffer).
- **Optionsseite:** nur Tokens aus `vars.css`, keine Hex-Werte in `options.css`. Neue Tokens zuerst in `DESIGN.md` dokumentieren.

## 7. Fehlerbehandlung

| Situation | Muster im Code | Regel |
|---|---|---|
| REST-Aufruf schlägt fehl | `fetchIssue` liefert `null`, DOM-Titel und Präfix bleiben | Jira-Daten aus REST sind Verbesserung, nie Voraussetzung. |
| Jira-Element/Global fehlt | Nichts rendern und auf die nächste DOM-Änderung warten (`syncPanel`), kein Throw | Extension darf Jira **niemals** brechen. Im Page-Kontext keine unbehandelten Exceptions. |
| Ungültige gespeicherte Settings | `try { JSON.parse } catch { return DEFAULTS }` + `normalizeSettings` | Immer auf Defaults zurückfallen. |
| Storage-Schreibfehler (Optionsseite) | `try/catch`, `console.error`, sichtbares Feedback `options.saveFailed`, Tab bleibt offen | Fehler dem Nutzer zeigen, nicht verschlucken. |
| Clipboard | `writeText` → Fallback `execCommand`; Rückgabe `Promise<boolean>`; Erfolgsfeedback nur bei `true` | Kein falsches „Kopiert“. |
| Validierung | Funktion liefert i18n-Key oder `null` (`validateBranchName`) | Fachfunktionen liefern Fehler-**Keys**, UI übersetzt. |

- Logging im Page-Kontext nur über `logThis` (`utils.js`) mit Präfix `[LE_CHECKOUT]`; standardmäßig aus (`CONFIG.LOG_LEVEL = NONE`). Kein direktes `console.log` in `content/`.
- In der Optionsseite ist `console.error` für technische Fehler zulässig.

## 8. Testing-Standards

| Ebene | Werkzeug | Gegenstand | Befehl |
|---|---|---|---|
| Unit | `node:test` + `node:assert/strict` | Reine Logik (`settings.js`, `branch-name.js`), Locale-Parität | `npm test` |
| Browser | Playwright (`playwright-core`, Chrome-Channel) gegen lokale Fixtures | Options-UI, Panel-Verhalten, Live-Updates, REST-Fälle (Erfolg, Verzögerung, Fehler) | `npm run test:browser` |
| E2E | Playwright (Chromium) + Selenium (Firefox) gegen das **gebaute Release-ZIP** | Injektion On-Prem/Cloud, Storage | `npm run test:e2e` |

Regeln:
- **[Ist]** Kein Test-Framework außer `node:test`; keine Mocks-Bibliothek. Fixtures als minimale HTML-Strings, die genau die von `content.js` genutzten Jira-Selektoren/Globals nachbilden (`ISSUES` in `emoji.browser.mjs`, `fixtures` in `extension.e2e.mjs`). REST-Antworten werden per Route gemockt, Fehlerfälle über `apiStatus`.
- **[Ist]** Testnamen beginnen mit `should …` und beschreiben Verhalten.
- **[Ist]** E2E testet das ausgelieferte Artefakt, nicht `components/` – Änderungen am Manifest oder an `web_accessible_resources` sind daher nur per E2E abgesichert.
- **[Ist]** Fachlogik-Änderungen in `settings.js` erfordern Unit-Tests; jede neue Settings-Migration einen eigenen Testfall (vgl. `should migrate the old negated hideEmojis setting`).
- **[Ist]** Neue Jira-Selektoren (Cloud/On-Prem) erfordern angepasste Fixtures.
- **[Empfohlen]** Jeder Bugfix bekommt zuerst einen fehlschlagenden Test.
- **[Empfohlen]** `detectIssueKey` als reine Funktion (URL → Key) extrahieren und unit-testen; aktuell nur per Browser-/E2E-Test abgedeckt.
- **[Ist]** `npm test` läuft lokal via lefthook `pre-push` und in CI (`e2e.yml`).

## 9. Qualitäts-Gates (Definition of Done)

Vor einem PR:
1. `npm run check` und `npx stylelint "**/*.css"` fehlerfrei (pre-commit/pre-push erzwingen das für gestagte Dateien).
2. `npm test` grün.
3. Bei Änderungen an `manifest.json`, `content/` oder Injektionslogik: `npm run test:e2e` grün (läuft auch in CI).
4. Bei UI-Änderungen: `npm run test:browser` lokal grün; Verhalten in Jira Cloud **und** On-Premise bedacht; Dark Mode geprüft.
5. Neue Texte in allen drei Sprachen; neue Settings abwärtskompatibel.
6. Neue Berechtigungen (`permissions`, `host_permissions`, `web_accessible_resources`) nur mit ADR unter `docs/decisions/` (Vorlage `0000-template.md`, fortlaufende Nummer, Status `Proposed`/`Accepted`/…). Datenschutzrelevante Änderungen zusätzlich mit `PRIVACY_POLICY.md` und der Firefox-`data_collection_permissions`-Deklaration abgleichen.
7. Version nur über `npm version …` erhöhen (synchronisiert `manifest.json`).

## 10. Branch-Namenskonvention

**[Ist]** Gilt plattformübergreifend (GitHub, GitLab, Bitbucket). Umgesetzt in `slugify`/`buildBranchName` (`components/branch-name.js`), vollständig abgedeckt durch `test/branch-name.test.mjs`. Änderungen an den Regeln erfordern zuerst einen angepassten Testfall.

**Format:** `<prefix>/<JIRA-KEY>-<slug>` – z. B. `feature/PROJ-123-user-login`. Bei leerem Slug: `<prefix>/<JIRA-KEY>`.
- `prefix`: ein Key aus `CONFIG.BRANCH_PREFIXES` (`feature`, `fix`, `docs`, `style`, `refactor`, `build`, `ci`, `perf`, `test`, `chore`, `revert`).
- `JIRA-KEY`: unverändert in Großbuchstaben (`[A-Z][A-Z0-9_]+-[0-9]+`).
- `slug`: aus Ticket-Titel bzw. eigenem Namen, max. 255 Zeichen.

### Zeichen-Mapping

| Kategorie | Zeichen | Ersatz | Beispiel |
|---|---|---|---|
| Deutsche Umlaute | `ä Ä` / `ö Ö` / `ü Ü` / `ß` | `ae` / `oe` / `ue` / `ss` | `Änderung` → `aenderung`, `Straße` → `strasse` |
| Lateinische Sonderbuchstaben | `ø æ œ ł đ ð þ` (inkl. Großbuchstaben) | `o` / `ae` / `oe` / `l` / `d` / `d` / `th` | `Søren Ærø` → `soren-aero`, `Þór` → `thor` |
| Ligaturen, Kompatibilitätszeichen | `ﬁ`, `Ⅳ` | Zerlegung per NFKD | `ﬁle` → `file`, `Ⅳ Release` → `iv-release` |
| Akzente & Diakritika | `é è ê á à ó ñ ç …` | ASCII-Basisbuchstabe | `Café` → `cafe` |
| Großbuchstaben (Slug) | `A–Z` | `a–z` | `UserLogin` → `userlogin` |
| Whitespace | Leerzeichen, Tab | `-` | `Fix Login` → `fix-login` |
| Punkte, Schrägstriche | `.` `/` | `-` | `v1.2.0` → `v1-2-0`, `UI/UX Fix` → `ui-ux-fix` |
| Unterstrich | `_` | bleibt | `user_id` → `user_id` |
| Verbotene Git-Zeichen | `~ ^ : ? * [ \ @{` | entfernen | `Bug? Fix: 1` → `bug-fix-1` |
| Satz-/Sonderzeichen | `! " ' ( ) , ; & % $ # @ + = < >` | entfernen | `Fix (neu) & Test!` → `fix-neu-test` |
| Trenner-Folgen | `--`, `__`, `-_` … | `-` | `Fix - Login` → `fix-login` |
| Ränder | `-` `_` | entfernen | `-fix-login-` → `fix-login` |

`/` steht ausschließlich als Trenner nach dem Präfix.

### Pipeline-Reihenfolge

1. Umlaute ersetzen, danach Diakritika entfernen (`normalize('NFKD')` + `\p{M}`; NFKD löst auch Ligaturen und Kompatibilitätszeichen wie `ﬁ`, `Ⅳ` auf). Umgekehrt würde `ä` zu `a` statt `ae`.
2. Kleinschreibung (nur Slug; der Jira-Key wird separat angefügt).
3. Whitespace, `.` und `/` → `-`.
4. Whitelist `[a-z0-9_-]`, alles andere entfernen.
5. Trenner-Folgen zusammenfassen, Ränder trimmen; nach dem Kürzen auf 255 Zeichen erneut trimmen.

### Prüf-Regex

```regex
# Slug
^[a-zA-Z0-9]+([/_-][a-zA-Z0-9]+)*$
# Vollständiger Branch (Präfixliste aus CONFIG.BRANCH_PREFIXES)
^(feature|fix|docs|style|refactor|build|ci|perf|test|chore|revert)/[A-Z][A-Z0-9_]+-[0-9]+(-[a-z0-9_]+)*$
```
