---
id: decision-2
title: Use semantic CSS variables for web UI colors
date: '2026-05-25 15:21'
status: accepted
---
## Context

`doc-4` cataloged the web UI's color drift across `src/web/components` and `src/web/App.tsx`.
The audit showed three competing color families in active use:

- `neutral-*` on newer board, table, modal, and layout surfaces
- `gray-*` on older forms, detail pages, settings, statistics, drafts, and initialization flows
- `stone-*` as an accidental focus/navigation accent on some interactive controls

That drift made the web UI inconsistent, harder to theme, and difficult to rebrand safely.
Task `BACK-416` also explicitly keeps terminal UI colors out of scope, because `src/ui/components` uses bblessed color names rather than Tailwind utilities.

## Decision

We will use a small semantic CSS-variable color contract for the **web UI only**.

### Token groups

The contract lives in `src/web/styles/source.css` and defines:

- **Neutral surfaces**: `canvas`, `surface`, `surface-muted`, `surface-muted-strong`, `surface-inverse`, `overlay`
- **Structural tokens**: `border`, `border-strong`
- **Text tokens**: `foreground`, `foreground-muted`, `foreground-subtle`, `foreground-inverse`
- **Interaction tokens**: `brand`, `brand-emphasis`, `brand-soft`, `focus`
- **Semantic state tokens**: `info`, `success`, `warning`, `danger`
- **Domain tokens**: `priority-high|medium|low` and `status-todo|in-progress|done`

### Palette rules

- Neutral UI surfaces use the neutral family in both themes.
- Brand and focus default to **blue**.
- Success and done default to **green**.
- Warning, read-only, and cross-branch accents default to **amber**.
- Error and destructive actions default to **red**.
- `stone-*` is not a semantic accent in the web UI and must not be used as the default focus or navigation color.

### Usage rules

- `src/web/components` and `src/web/App.tsx` should use semantic Tailwind aliases generated from the CSS variables, or the shared recipes in `src/web/lib/ui-styles.ts`.
- Raw Tailwind family choices such as `gray-*`, `neutral-*`, `stone-*`, direct `blue-*`, `emerald-*`, `green-*`, `red-*`, `amber-*`, `yellow-*`, and `purple-*` should not be used in web component markup except where a documented exception is needed.
- Native browser UI should follow the active theme via `color-scheme` on the root element, with `<meta name="color-scheme" content="light dark">` declared in `src/web/index.html`.

## Consequences

### Positive

- The web UI has one documented palette contract instead of per-component color choices.
- Components can be themed or rebranded by editing token values instead of auditing dozens of JSX class strings.
- Focus rings, buttons, badges, warnings, and destructive actions behave consistently across pages.

### Negative

- Web component styling becomes more dependent on the shared token layer in `source.css`.
- New contributors must learn the semantic token names instead of reaching for raw Tailwind color families.

### Follow-up

- Terminal UI color cleanup remains separate future work.
- If the project later needs a broader visual system, this token contract can act as the first stable theming layer rather than introducing a new UI framework.

