---
id: BACK-416
title: Establish web UI color design system and migrate components
status: In Progress
assignee:
  - '@pi'
created_date: '2026-05-25 14:36'
updated_date: '2026-05-25 15:32'
labels:
  - ui
  - colors
  - design-system
  - web
dependencies: []
documentation:
  - doc-4
priority: medium
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Use the UI color audit in doc-4 to make the web application's color usage consistent, themeable, and easy to rebrand.

The implementation should establish a small semantic color system for the React web UI, then migrate every component in src/web/components plus the App loading fallback to use those tokens instead of directly mixing gray, neutral, stone, blue, emerald, green, red, amber, yellow, and purple Tailwind utilities.

Scope is the web UI only. Terminal UI colors in src/ui/components are intentionally out of scope because they use bblessed color names rather than Tailwind utilities.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 A semantic web color token contract exists in src/web/styles/source.css with CSS variable defaults for light and dark themes and Tailwind v4 aliases for use in class names.
- [x] #2 src/web/index.html and base CSS declare light/dark color-scheme support so native browser UI follows the active theme.
- [x] #3 A small shared internal style recipe module at src/web/lib/ui-styles.ts covers repeated panels, fields, buttons, badges, text, and focus states without introducing a new UI framework or broad component abstraction.
- [x] #4 Every file in src/web/components and the src/web/App.tsx loading fallback uses semantic color tokens/style recipes for surfaces, borders, text, forms, focus rings, buttons, and status/priority badges.
- [x] #5 Stone is no longer used as an accidental focus/navigation accent; brand/focus defaults to blue, success/done defaults to green, warnings default to amber, and errors/destructive actions default to red.
- [x] #6 The color contract is documented in a Backlog decision titled "Use semantic CSS variables for web UI colors" and references doc-4 as the source audit.
- [ ] #7 Verification includes color-family search checks plus bunx tsc --noEmit, bun run check ., bun test, bun run build, and a light/dark browser smoke test of the main UI surfaces.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Define the web color contract in src/web/styles/source.css using CSS custom properties and Tailwind v4 theme aliases.
   - Keep the existing class-based .dark theme behavior; do not replace ThemeContext with light-dark() in this task.
   - Add a <meta name="color-scheme" content="light dark"> in src/web/index.html and set color-scheme on the root for native controls.
   - Default surfaces should use the neutral family: canvas neutral-50/neutral-950, surface white/neutral-900, muted/hover surfaces neutral-50/100 and neutral-800/900, borders neutral-200/800 and strong borders neutral-300/700, text neutral-900/100, muted text neutral-500/400, subtle text neutral-400/500.
   - Define semantic aliases for brand/focus, danger, warning, success, info, priority high/medium/low, and status to-do/in-progress/done. Default brand/focus is blue; success/done is green; warnings/cross-branch/read-only are amber; destructive/error is red; remove stone as an implicit focus/navigation accent.

2. Add src/web/lib/ui-styles.ts as the small internal style recipe module instead of introducing a UI framework.
   - Include only repeated class recipes: panel/card, field/select/textarea, label/help text, primary button, secondary button, danger button, subtle icon button, badge/chip, empty state, focus ring.
   - Recipes should use semantic Tailwind utilities generated from the CSS variables, not hard-coded Tailwind color families.
   - Keep component-specific layout, spacing, typography, and behavior inside each component.

3. Migrate components by dependency and visual surface group.
   - App chrome first: App loading fallback, Layout, Navigation, SideNavigation, ThemeToggle, Modal, LoadingSpinner.
   - Reused form helpers next: AcceptanceCriteriaEditor, ChipInput, DependencyInput, then Settings.
   - Task surfaces next: Board, TaskCard, TaskColumn, TaskList, TaskDetailsModal, CleanupModal.
   - Older gray-family pages next: DecisionDetail, DocumentationDetail, DraftsList, InitializationScreen, MilestonesPage, MilestoneTaskRow, Statistics, ErrorBoundary.
   - Isolated semantic components last: HealthIndicator and SuccessToast. MermaidMarkdown should remain mostly unchanged except where editor color overrides can consume the new tokens cleanly.

4. Document the contract for future agents.
   - Add a Backlog decision titled "Use semantic CSS variables for web UI colors" that names the token groups, default palette choices, and the rule that src/web/components should use semantic tokens/style recipes instead of raw Tailwind color families.
   - Reference doc-4 as the audit input and note that terminal UI color cleanup is separate future work.

5. Verify mechanically and visually.
   - Run searches over src/web/components and src/web/App.tsx to confirm gray-*, neutral-*, stone-*, and direct brand blue-* utilities have been removed or are explicitly justified by the new token contract.
   - Run bunx tsc --noEmit, bun run check ., bun test, and bun run build.
   - Smoke test the browser UI in light and dark themes, covering board, task details modal, task list filters, settings forms, milestones, docs/decisions, drafts, statistics, error/loading states, and cleanup modal.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Starting implementation with the taste-design skill as the visual calibration source for semantic color tokens and component recipes. Reviewing doc-4 audit plus existing web UI styles before migrating components.

Implemented the web color contract in src/web/styles/source.css with semantic CSS variables, Tailwind v4 aliases, root color-scheme handling, and accent-color. Added src/web/lib/ui-styles.ts for shared panel/field/button/badge/focus recipes and migrated src/web/components plus src/web/App.tsx off raw Tailwind color families onto semantic tokens. Added decision-2 (Use semantic CSS variables for web UI colors) referencing doc-4. Verification: raw web utility color-family search across src/web/components and src/web/App.tsx is now zero for gray/neutral/stone/blue/emerald/green/red/amber/yellow/purple; bunx tsc --noEmit, bun run check ., bun test, and bun run build all pass. Route-level smoke check via local browser server returned HTTP 200 for /, /tasks, /settings, /milestones, and /drafts. I attempted to automate a light/dark browser smoke check as well, but this harness did not provide a working Playwright test runtime without adding new project dependencies.
<!-- SECTION:NOTES:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 bunx tsc --noEmit passes when TypeScript touched
- [x] #2 bun run check . passes when formatting/linting touched
- [x] #3 bun test (or scoped test) passes
<!-- DOD:END -->
