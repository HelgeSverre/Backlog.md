---
id: BACK-418
title: Optimize browser UI performance from benchmark findings
status: To Do
assignee:
  - '@pi'
created_date: '2026-05-25 18:01'
labels:
  - performance
  - web-ui
  - optimization
dependencies:
  - BACK-417
references:
  - BACK-417
  - 'https://developer.chrome.com/docs/devtools/performance/overview'
  - browser/perf/2026-05-25T17-51-24-080Z/summary.json
  - browser/perf/2026-05-25T17-51-59-441Z/chrome-trace.json
  - browser/perf/2026-05-25T17-59-13-266Z/summary.json
documentation:
  - docs/performance-benchmarking.md
priority: high
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Use the repeatable Playwright/CDP benchmark from BACK-417 to improve the browser UI hot paths found in the medium and large fixture runs. The measured bottlenecks are: (1) /api/statistics reloads and recomputes from filesystem/branch-loading paths instead of using the warm web content store; (2) task search scales poorly with Fuse fuzzy search for exact/common task queries; (3) opening TaskDetailsModal preloads all tasks for the dependency picker even in preview mode; (4) initial app load has a consistent ~100-130ms module-script long task from the bundled web UI/editor code; (5) startup and route transitions duplicate bootstrap requests such as /api/version, /api/tasks, /api/statuses, /api/config, /api/search, and milestone endpoints.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Large fixture statistics p50 improves from ~2314ms to under 500ms, measured with bun run perf:web -- --size large --runs 3 --warmup 1 --cpu 4
- [ ] #2 Medium fixture statistics p50 improves from ~381ms to under 200ms, measured with bun run perf:web -- --size medium --runs 7 --cpu 4
- [ ] #3 Large fixture search p50 improves from ~758ms to under 300ms for exact/common task queries
- [ ] #4 Opening a preview task modal no longer triggers an eager /api/tasks?crossBranch=true request for dependency picker data
- [ ] #5 The main module-script long task is reduced below 80ms on the medium fixture, or a documented follow-up is created if code splitting needs a larger refactor
- [ ] #6 Benchmark before/after summaries are recorded in the task implementation notes with artifact paths
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Baseline and inspect existing artifacts:
   - Medium artifact: browser/perf/2026-05-25T17-51-24-080Z/summary.json
   - Medium trace: browser/perf/2026-05-25T17-51-59-441Z/chrome-trace.json
   - Large artifact: browser/perf/2026-05-25T17-59-13-266Z/summary.json

2. Fix /api/statistics first:
   - Current path: src/server/index.ts handleGetStatistics() -> core.loadAllTasksForStatistics() -> filesystem/branch-loading paths.
   - Prefer the already initialized ContentStore for web UI statistics, plus drafts/statuses as needed.
   - Consider caching the computed statistics and invalidating when ContentStore broadcasts a new version.
   - Keep CLI overview behavior unchanged unless deliberately refactored to share the faster path safely.

3. Fix modal eager task fetch:
   - Current path: src/web/components/TaskDetailsModal.tsx reset effect calls apiClient.fetchTasks() on every open.
   - Move dependency-task loading behind edit/create mode or dependency-input focus/open.
   - Prefer passing existing App task data into the modal if sufficient.

4. Improve search hot path:
   - Current path: src/core/search-service.ts search() always uses Fuse for non-empty queries.
   - Add fast paths for exact task ID/title matches and task-only searches before Fuse.
   - Consider separate task-only indexing or disabling includeMatches for API calls that do not need highlights.

5. Reduce startup long task / bundle cost:
   - Trace shows v8.evaluateModule and module-script long frames around chunk-c08e5tra.js.
   - Audit App.tsx static imports of heavy routes/editor components: TaskDetailsModal, DocumentationDetail, DecisionDetail, @uiw/react-md-editor.
   - Use React.lazy or component-level dynamic imports where simple and safe.

6. Reduce duplicate bootstrap requests if still visible after P0/P1 fixes:
   - Current repeated requests include /api/version, /api/tasks?crossBranch=true, /api/statuses, /api/config, /api/search, /api/milestones, /api/milestones/archived.
   - Either add a web bootstrap endpoint or share/collapse client-side initial data fetches.

7. Verify with:
   - bunx tsc --noEmit
   - bun run check .
   - bun test
   - bun run perf:web -- --size medium --runs 7 --cpu 4
   - bun run perf:web -- --size large --runs 3 --warmup 1 --cpu 4
   - Optional: bun run perf:web:profile -- --size medium --runs 1 --warmup 0 --cpu 4
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Benchmark findings from 2026-05-25:

Medium fixture, 500 tasks, 7 measured runs, 4x CPU (browser/perf/2026-05-25T17-51-24-080Z/summary.json):
- tasksLoadMs p50 425.3ms, p95 472.4ms
- searchMs p50 216.0ms, p95 273.7ms
- modalOpenMs p50 111.5ms, p95 132.7ms
- boardLoadMs p50 238.1ms, p95 247.1ms
- statisticsLoadMs p50 380.9ms, p95 487.0ms
- longTaskMaxMs p50 107.0ms, p95 130.0ms

Large fixture, 2,000 tasks, 3 measured runs, 4x CPU (browser/perf/2026-05-25T17-59-13-266Z/summary.json):
- tasksLoadMs p50 604.1ms, p95 619.2ms
- searchMs p50 757.5ms, p95 765.1ms
- modalOpenMs p50 250.1ms, p95 250.3ms
- boardLoadMs p50 435.8ms, p95 452.9ms
- statisticsLoadMs p50 2314.0ms, p95 2315.4ms
- /api/statistics took ~2158-2176ms per measured large run
- /api/search query took ~542-544ms per measured large run
- /api/tasks?crossBranch=true appears repeatedly; the modal open path includes a large all-task fetch (~295-305ms on large)

Chrome trace details (browser/perf/2026-05-25T17-51-59-441Z/chrome-trace.json):
- One consistent module-script long task: ~104ms in profile run, ~100-130ms across benchmark runs
- Trace top events include v8.evaluateModule (~108-180ms) and v8.parseOnBackground (~63ms), source chunk-c08e5tra.js

Likely code locations:
- src/server/index.ts handleGetStatistics()
- src/core/backlog.ts loadAllTasksForStatistics()
- src/core/statistics.ts getTaskStatistics()
- src/core/search-service.ts SearchService.search() and Fuse setup
- src/web/components/TaskDetailsModal.tsx eager apiClient.fetchTasks()
- src/web/App.tsx static route/modal imports and initial loadAllData()
- src/web/components/SideNavigation.tsx duplicate getWebVersion() call
<!-- SECTION:NOTES:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 bunx tsc --noEmit passes when TypeScript touched
- [ ] #2 bun run check . passes when formatting/linting touched
- [ ] #3 bun test (or scoped test) passes
<!-- DOD:END -->
