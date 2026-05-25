---
id: BACK-417
title: Add repeatable web UI performance benchmarking
status: Done
assignee:
  - '@pi'
created_date: '2026-05-25 16:41'
updated_date: '2026-05-25 16:55'
labels:
  - performance
  - web-ui
  - testing
dependencies: []
priority: medium
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Add a repeatable Playwright/CDP benchmarking and profiling harness for the Backlog.md browser UI so we can measure task-list load, search interaction, modal open, board load, and statistics load with synthetic fixtures and optional Chrome trace artifacts.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Synthetic fixture generation supports small, medium, and large Backlog projects
- [x] #2 Benchmark mode runs the same browser flow repeatedly and reports median/p95 metrics
- [x] #3 Profile mode saves a Chrome DevTools trace and run artifacts under browser/perf
- [x] #4 The flow covers tasks list load, search, task modal open, board load, and statistics load
- [x] #5 Documentation explains setup, commands, and how to interpret artifacts
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Implemented scripts/perf/web-e2e.ts as a Playwright + Chrome DevTools Protocol harness with synthetic fixture generation for small/medium/large projects, repeated benchmark runs, browser PerformanceObserver metrics, API timings, optional Chrome trace capture, and baseline saving. Added package scripts, Playwright dependency/lock updates, artifact gitignore entry, and docs/performance-benchmarking.md.

Verified with:
- bun scripts/perf/web-e2e.ts --size small --runs 1 --warmup 0 --cpu 1
- bun scripts/perf/web-e2e.ts --project . --runs 1 --warmup 0 --cpu 1
- bun scripts/perf/web-e2e.ts --size small --runs 1 --warmup 0 --cpu 1 --profile
- bunx tsc --noEmit
- bun run check .
- bun test
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Added repeatable web UI performance benchmarking for Backlog.md. The new harness creates deterministic synthetic Backlog projects, launches the browser UI against them, runs a Playwright e2e flow over task list load, search, modal open, board load, and statistics load, then reports p50/p95/min/max/mean metrics with browser-side LCP/CLS/long-task/Long Animation Frame/event signals and API timing details. Profile mode saves a Chrome DevTools-compatible trace under browser/perf, and docs explain setup, commands, artifacts, and repeatability guidance.
<!-- SECTION:FINAL_SUMMARY:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 bunx tsc --noEmit passes when TypeScript touched
- [x] #2 bun run check . passes when formatting/linting touched
- [x] #3 bun test (or scoped test) passes
<!-- DOD:END -->
