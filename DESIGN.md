# LeCheckout — Design System (`DESIGN.md`)

Dieses Dokument definiert die visuellen Design-Tokens, Farbpaletten, Typografie und Komponenten-Richtlinien für **LeCheckout**.

---

## 1. Übersicht & Markenpersönlichkeit

- **Name:** LeCheckout
- **Modi:** Dark Mode (`color-scheme: dark`, Standard) · *Light Mode (Geplant)*
- **Schriftart:** `"Geist", -apple-system, "BlinkMacSystemFont", "Segoe UI", sans-serif` (UI) & Monospace für Git-Befehle *(Hinweis: `Geist` ist nicht als `@font-face` gebündelt und greift, sofern lokal installiert; sonst System-Font)*
- **Eckenradius:** `8px` (`0.5rem`)
- **Stil:** Developer Precision — hoher Kontrast, klare Hierarchie, fokussierte Akzentfarben.

---

## 2. Farbpalette (Color Tokens)

### Marken-, Akzent- & Statusfarben
| Token | Hex / Wert | Verwendung |
|---|---|---|
| `--primary` | `#5aadff` | Primäre Buttons (*Speichern*), aktive Auswahl-Ringe, Fokus-Zustände |
| `--primary-hover` | `#7bbdff` | Hover-Zustand für primäre Aktionen |
| `--primary-tint` | `rgb(90 173 255 / 8%)` | Subtiler Hintergrund für aktive Radio-Cards & Auswahlflächen |
| `--secondary` | `#0574ce` | Basis für `--separator` (Trennlinien) |
| `--secondary-tint` | `rgb(5 116 206 / 25%)` | *(Aktuell ungenutzt in `options.css`)* |
| `--separator` | *(via `--secondary`)* | Trennlinien |
| `--error` | `#ff8585` | Fehlermeldungen & Validierungshinweise |
| `--star` | `#f5a524` | Akzentfarbe für *Star Repo* im Footer |
| `--sponsor` | `#db61a2` | Akzentfarbe für *Sponsor* im Footer |

### Surface- & Text-Hierarchie (Dark Mode)
| Token | Hex | Verwendung |
|---|---|---|
| `--surface` | `#0b1326` | Haupt-Hintergrund der Optionsseite |
| `--surface-lowest` | `#060d20` | Textfarbe des Primär-Buttons (*Speichern*) |
| `--surface-low` | `#131b2e` | Karten & Sektionen (*Branches*, *Git-Befehl*, *Optik im Frontend*) |
| `--surface-bright` | `#31394e` | Erhöhte Flächen, **Rahmen für Karten & Container**, Inset-Rahmen & Hover-Hintergrund des Sekundär-Buttons |
| `--border-control` | `#646e89` | **Rahmen für Inputs, Dropdowns und Radio-Cards** sowie Karten-Rahmen bei `:hover` und `[open]` |
| `--text-strong` | `#fff` | Überschriften, stark hervorgehobene Texte, Checkbox-/Radio-Indikatoren & Hover-Rahmen |
| `--text` | `#dae2fd` | Primäre Textfarbe auf dunklen Flächen |
| `--text-dim` | `#c8cfe0` | Sekundäre Textfarbe, Hilfstexte & Beschreibungen |

---

## 3. Typografie

- **Primäre Schriftfamilie (Optionsseite):** `"Geist", -apple-system, "BlinkMacSystemFont", "Segoe UI", sans-serif`
- **Monospace (Jira-Code-Bar):** `ui-monospace, SFMono-Regular, Menlo, Consolas, monospace` *(hart codiert in `content.css`, da `vars.css` dort nicht geladen wird; `--mono` wird auf der Optionsseite nicht verwendet)*
- **Hierarchie (Optionsseite):**
  - **Seitentitel (`h1`):** `24px` (`1.5rem`), `font-weight: 600`, hoher Kontrast (`--text-strong`)
  - **Sektions-Überschriften (`h2`):** `16px` (`1rem`), `font-weight: 600`
  - **Body:** `14px` (`0.875rem`), `font-weight: 400`, `line-height: 1.5`
  - **Labels:** `14px` (`0.875rem`), `font-weight: 600`
  - **Hilfstexte:** `12px` (`0.75rem`), gedimmte Textfarbe (`--text-dim`)

---

## 4. Abstände & Formen

- **Spacing-Skala (`--space-*`):**
  - `--space-md`: `12px` (Sektionsabstand in `.page` via `gap: var(--space-md)`)
  - `--space-lg`: `16px` (Vertikales Karten-Padding)
  - `--space-xl`: `20px` (Horizontales Karten-Padding)
- **Standard-Eckenradius:** `8px` (`0.5rem`) für Karten, Inputs, Dropdowns und Buttons *(Ausnahme: Jira-Code-Bar nutzt `4px` / `0.25rem`)*
- **Karten-Padding:** `16px 20px` (`--space-lg` / `--space-xl`)
- **Abstand zwischen Sektionen:** `12px` (`--space-md`)
- **Rahmen:** `1px solid`
  - **Karten & Container:** `#31394e` (`--surface-bright`), bei `:hover` und `[open]` Wechsel auf `#646e89` (`--border-control`)
  - **Inputs & Radio-Cards:** `#646e89` (`--border-control`)

---

## 5. Komponenten-Richtlinien

### Optionsseite (`options.css`)
- **Primärer Button (*Speichern*):** Hintergrund `#5aadff` (`--primary`), Textfarbe `#060d20` (`--surface-lowest`), `8px` Radius, Hover `#7bbdff` (`--primary-hover`).
- **Sekundärer Button (*Abbrechen*):** Transparenter Hintergrund mit Inset-Rahmen in `--surface-bright` (`#31394e`); beim Hover färbt sich der Hintergrund in `--surface-bright`.
- **Radio-Cards:** `8px` Radius, Rahmen `#646e89` (`--border-control`); aktiver Zustand mit `#5aadff`-Rahmen und `rgb(90 173 255 / 8%)` (`--primary-tint`) Hintergrund.

### Jira-Vorgangsansicht (`content.css`)
Die Code-Bar in Jira Cloud und Server nutzt Atlassian-Farbtokens (`--ds-*`), ein Präfix-Dropdown und einen blauen Kopierbutton:

- **Ausnahme Eckenradius:** `4px` (`0.25rem`) statt `8px`, passend zum Atlassian Design System.
- **Ausnahme Schrift:** Übernimmt mit `font: inherit` die Atlassian-Schrift (nicht Geist), nutzt `font-weight: 500` und `1rem` statt `14px`. Monospace nutzt `ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`.
- **Namensfeld und Vorschau aktiv:** Das Namensfeld steht zwischen Dropdown und Kopierbutton, die Vorschau darunter über die gesamte Breite.
- **Nur Vorschau aktiv:** Die Vorschau nimmt den Platz des Namensfelds ein.
- **Beide deaktiviert:** Dropdown und Kopierbutton stehen direkt nebeneinander.

Dropdown, Eingabefeld, Vorschau und Kopierbutton sind gleich hoch. Die Code-Bar beginnt bündig mit der Überschrift; eine Vorschau unterhalb der ersten Zeile schließt rechts bündig mit dem Kopierbutton ab. Die Code-Bar verwendet kein `<form>`-Element, damit Jira-spezifische Formularstile diese Abstände nicht überschreiben *(Hinweis: Die CSS-ID `#browser-extension-gitbranch__form` ist historisch gewachsen)*.

Das Stylesheet der Code-Bar wird ausschließlich über das Erweiterungsmanifest eingebunden.

In schmalen Jira-Spalten wechseln Namensfeld und Vorschau in eigene Zeilen. Im Modus „Nur Branch-Name“ zeigt die Vorschau nur den Teil nach dem Präfix, z. B. `JOL-52-design-optimization`. Die Einstellung für die vollständige Befehlsvorschau und der kopierte Inhalt bleiben unverändert.

- **Kopier-Feedback:** `:active` dunkelt den Button ab (`--ds-background-brand-bold-pressed`); nach erfolgreichem Kopieren wird er für 1,5 s grün (`.is-copied`, `--ds-background-success-bold`) und zeigt „Kopiert“.

### Extension-Popup
- Das Popup (`default_popup`) rendert die Optionsseite (`options.html`) und nutzt damit dieselben `vars.css`-Tokens und Komponenten wie oben beschrieben. Es gibt kein eigenes Popup-Stylesheet.
