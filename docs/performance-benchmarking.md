# Web UI performance benchmarking

Backlog.md includes a repeatable Playwright + Chrome DevTools Protocol harness for local browser UI benchmarking.

## Setup

Install dependencies and the Chromium browser used by Playwright:

```bash
bun i
bunx playwright install chromium
```

## Quick start

```bash
# Run the default synthetic fixture: 1 warmup + 5 measured runs, 4x CPU throttle
bun run perf:web

# Use a larger fixture and more measured runs
bun run perf:web -- --size large --runs 10 --cpu 4

# Capture a Chrome DevTools Performance trace for one extra profiled flow
bun run perf:web:profile -- --size medium --cpu 4

# Save a local baseline report under browser/perf/baseline-<size>.json
bun run perf:web:baseline -- --size medium --runs 10
```

Artifacts are written to `browser/perf/<timestamp>/` and are ignored by git.

## What the benchmark covers

The scripted e2e flow uses a deterministic synthetic Backlog project by default and measures:

1. `/tasks` initial task-list load.
2. Task search through the web search API.
3. Opening the task details modal.
4. `/` Kanban board load.
5. `/statistics` statistics load.

Each run also collects browser-side signals with `PerformanceObserver`:

- Largest Contentful Paint (`lcp`).
- Cumulative Layout Shift (`cls`).
- Long task count/total/max.
- Long Animation Frame count/total/max when supported by Chromium.
- Maximum observed event duration as a lightweight INP-adjacent signal.
- Per-request `/api/*` timings observed by Playwright.

The terminal report summarizes measured runs with min, p50, p95, max, and mean values. Warmup runs are printed but excluded from the summary.

## Fixture sizes

```txt
small   50 tasks
medium  500 tasks
large   2,000 tasks
```

The fixture disables cross-branch checks and remote operations so the benchmark focuses on browser UI, local file loading, search, rendering, and endpoint work.

## Profiling with Chrome DevTools

`bun run perf:web:profile` writes `chrome-trace.json` in the artifact directory. Open Chrome DevTools, go to **Performance**, choose **Load profile**, and select that file.

Use benchmark mode for repeatable numbers. Use profile mode when a benchmark regresses and you need flame charts, screenshots, main-thread tasks, and rendering details.

## Benchmarking a real project

To benchmark the current repository or another initialized Backlog project:

```bash
bun run perf:web -- --project . --runs 7 --cpu 4
```

Synthetic fixtures are better for comparing changes over time. Real-project runs are useful when investigating a user-reported performance issue.

## Repeatability notes

- Keep viewport fixed at the script default (`1280x720`) unless you intentionally change the harness.
- Prefer median/p95 over single-run values.
- Keep `--profile` off for normal benchmark runs because tracing adds overhead.
- Run on a quiet machine when comparing before/after changes.
- If CSS changed, run `bun run build:css` before benchmarking so the served generated stylesheet is current.
