---
id: BACK-414
title: Use available port for browser web UI
status: Done
assignee:
  - '@pi'
created_date: '2026-05-25 11:15'
updated_date: '2026-05-25 11:18'
labels: []
dependencies: []
priority: medium
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
The browser/web UI server currently binds directly to the configured/default port and exits with EADDRINUSE when another Backlog.md browser instance is already running. Improve startup so multiple browser instances can run concurrently by selecting an available port starting from the requested/default port, using get-port or an equivalent package.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Starting a second browser UI while the default port is occupied chooses another available port instead of crashing.
- [x] #2 Explicit --port and configured defaultPort are treated as the preferred starting port.
- [x] #3 Startup logs and browser opening use the actual bound port.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Add get-port as the server port resolver.
2. Resolve the requested/configured/default port to an available candidate before calling Bun.serve.
3. Add regression coverage for occupied requested/default ports.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Implemented port selection with get-port, using the requested/configured/default value as the starting point and scanning the next 100 user ports before falling back to get-port behavior. Added server tests for explicit requested ports and configured defaultPort when occupied. Verified with bun test src/test/server-port.test.ts, bunx tsc --noEmit, and bun run check .
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Updated the browser web UI server to resolve an available port before binding instead of crashing when the preferred port is already occupied. The preferred source remains the explicit port, then configured defaultPort, then 6420; startup logs and browser opening use the actual selected port. Added regression tests covering both requested-port and config defaultPort collision cases.

Verification:
- bun test src/test/server-port.test.ts
- bunx tsc --noEmit
- bun run check .
<!-- SECTION:FINAL_SUMMARY:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 bunx tsc --noEmit passes when TypeScript touched
- [x] #2 bun run check . passes when formatting/linting touched
- [x] #3 bun test (or scoped test) passes
<!-- DOD:END -->
