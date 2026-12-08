# LeCheckout — Design System (`DESIGN.md`)

Dieses Dokument definiert die visuellen Design-Tokens, Farbpaletten (Dark & Light Mode), Typografie und Komponenten-Richtlinien für **LeCheckout**.

---

## 1. Übersicht & Markenpersönlichkeit

- **Name:** LeCheckout
- **Modi:** Dark Mode (Standard) & Light Mode
- **Schriftart:** `Geist` (UI) & Monospace für Git-Befehle
- **Eckenradius:** `8px` (`rounded-lg`)
- **Stil:** Developer Precision — hoher Kontrast, klare Hierarchie, fokussierte Akzentfarben.

---

## 2. Farbpalette (Color Tokens)

### Marken- & Akzentfarben (Beide Modi)
| Token | Hex | Verwendung |
|---|---|---|
| **Primary** | `#5aadff` | Primäre Buttons (*Speichern*), aktive Auswahl-Ringe, Fokus-Zustände |
| **Secondary** | `#0574ce` | Sekundäre Akzente, Hover-Zustände, Badges |
| **Tertiary** | `#23192D` | Subtile Hintergrund-Akzente, Verläufe |
| **Neutral** | `#0F172A` | Basis-Hintergrund (Dark) / Kontrast-Text (Light) |

### Surface-Hierarchie — Dark Mode
| Token | Hex | Verwendung |
|---|---|---|
| `surface` | `#0b1326` | Haupt-Hintergrund der Anwendung |
| `surface-dim` | `#0b1326` | Abgedunkelte Hintergrundfläche |
| `surface-container-lowest` | `#060d20` | Tiefste Ebene (z. B. Code-/Befehlsvorschau) |
| `surface-container-low` | `#131b2e` | Karten & Sektionen (*Basis-Branch*, *Git-Befehl*) |
| `surface-bright` | `#31394e` | Erhöhte Flächen, Hover-States, Input-Rahmen |

### Surface-Hierarchie — Light Mode
| Token | Hex | Verwendung |
|---|---|---|
| `surface` | `#f8f9ff` | Haupt-Hintergrund der Anwendung |
| `surface-dim` | `#d7dae1` | Abgedunkelte Hintergrundfläche, Trennlinien |
| `surface-container-lowest` | `#ffffff` | Karten & erhöhte Container (*Basis-Branch*, *Git-Befehl*) |
| `surface-container-low` | `#f1f3fb` | Sekundäre Flächen, Code-/Befehlsvorschau, Inputs |
| `surface-bright` | `#f8f9ff` | Helle Hover-States & aktive Flächen |

---

## 3. Typografie

- **Primäre Schriftfamilie:** `Geist`, sans-serif
- **Monospace (Befehlsvorschau):** `ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace`
- **Hierarchie:**
  - **Seitentitel (`h1`):** `24px` (`1.5rem`), `font-semibold`, hoher Kontrast
  - **Sektions-Überschriften (`h2`):** `16px` (`1rem`), `font-semibold`
  - **Body & Labels:** `14px` (`0.875rem`), `font-normal` / `font-medium`
  - **Hilfstexte:** `12px` (`0.75rem`), gedimmte Textfarbe

---

## 4. Abstände & Formen

- **Standard-Eckenradius:** `8px` für Karten, Inputs, Dropdowns und Buttons
- **Karten-Padding:** `20px` – `24px`
- **Abstand zwischen Sektionen:** `16px` (`gap-4`)
- **Rahmen:** `1px solid` (`#31394e` im Dark Mode, `#d7dae1` im Light Mode)

---

## 5. Komponenten-Richtlinien

- **Primärer Button (*Speichern*):** Hintergrund `#5aadff` (Dark) bzw. `#0574ce` / `#5aadff` (Light) mit hohem Textkontrast, `8px` Radius.
- **Sekundärer Button (*Abbrechen*):** Transparenter Hintergrund, subtiler Hover-Effekt.
- **Radio-Cards (*Optik im Frontend*):** `8px` Radius, aktiver Zustand mit `#5aadff`-Rahmen und leicht getöntem Hintergrund.
- **Code-Vorschau (*Befehlsvorschau*):** Hintergrund `#060d20` (Dark) bzw. `#f1f3fb` (Light), Monospace-Schrift, integrierter Copy-Button.

### Jira-Vorgangsansicht

Die Code-Bar in Jira Cloud und Server nutzt Atlassian-Farbtokens, ein Präfix-Dropdown und einen blauen Kopierbutton:

- **Namensfeld und Vorschau aktiv:** Das Namensfeld steht zwischen Dropdown und Kopierbutton, die Vorschau darunter über die gesamte Breite.
- **Nur Vorschau aktiv:** Die Vorschau nimmt den Platz des Namensfelds ein.
- **Beide deaktiviert:** Dropdown und Kopierbutton stehen direkt nebeneinander.

Dropdown, Eingabefeld, Vorschau und Kopierbutton sind gleich hoch. Die Code-Bar beginnt bündig mit der Überschrift; eine Vorschau unterhalb der ersten Zeile schließt rechts bündig mit dem Kopierbutton ab. Die Code-Bar verwendet kein `form`-Element, damit Jira-spezifische Formularstile diese Abstände nicht überschreiben.

Das Stylesheet der Code-Bar wird nur über das Erweiterungsmanifest eingebunden.

In schmalen Jira-Spalten wechseln Namensfeld und Vorschau in eigene Zeilen. Im Modus „Nur Branch-Name“ zeigt die Vorschau nur den Teil nach dem Präfix, z. B. `JOL-52-design-optimization`. Die Einstellung für die vollständige Befehlsvorschau und der kopierte Inhalt bleiben unverändert.

- **Kopier-Feedback:** `:active` dunkelt den Button ab (`--ds-background-brand-bold-pressed`); nach erfolgreichem Kopieren wird er für 1,5 s grün (`.is-copied`, `--ds-background-success-bold`) und zeigt „Kopiert“.
