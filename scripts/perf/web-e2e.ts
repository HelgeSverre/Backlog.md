#!/usr/bin/env bun

import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { basename, join, resolve } from "node:path";
import { type Browser, type CDPSession, chromium, type Page, type Request } from "playwright";

type FixtureSize = "small" | "medium" | "large";

type CliOptions = {
	size: FixtureSize;
	runs: number;
	warmup: number;
	cpu: number;
	profile: boolean;
	headed: boolean;
	keepFixture: boolean;
	saveBaseline: boolean;
	project?: string;
	output?: string;
	port?: number;
};

type RunTimings = {
	tasksLoadMs: number;
	searchMs: number;
	modalOpenMs: number;
	boardLoadMs: number;
	statisticsLoadMs: number;
};

type MetricBucket = {
	count: number;
	total: number;
	max: number;
	entries: Array<Record<string, unknown>>;
};

type BrowserMetrics = {
	lcp: number | null;
	cls: number;
	longTasks: MetricBucket;
	longAnimationFrames: MetricBucket;
	events: MetricBucket;
};

type ApiTiming = {
	path: string;
	status: number;
	durationMs: number;
};

type RunResult = RunTimings & {
	index: number;
	warmup: boolean;
	apiTimings: ApiTiming[];
	browserMetrics: BrowserMetrics;
};

type SummaryMetric = {
	min: number;
	p50: number;
	p95: number;
	max: number;
	mean: number;
};

type BenchmarkReport = {
	generatedAt: string;
	options: CliOptions;
	environment: {
		bun: string;
		platform: string;
		arch: string;
		nodeEnv: string;
	};
	projectPath: string;
	fixtureTaskCount: number | null;
	summary: Record<string, SummaryMetric>;
	runs: RunResult[];
	artifacts: {
		outputDir: string;
		tracePath?: string;
	};
};

const REPO_ROOT = resolve(import.meta.dir, "../..");
const DEFAULT_OUTPUT_ROOT = join(REPO_ROOT, "browser/perf");
const FIXTURE_TASK_COUNTS: Record<FixtureSize, number> = {
	small: 50,
	medium: 500,
	large: 2_000,
};
const BENCHMARK_METRICS: Array<keyof RunTimings> = [
	"tasksLoadMs",
	"searchMs",
	"modalOpenMs",
	"boardLoadMs",
	"statisticsLoadMs",
];

function parseArgs(argv: string[]): CliOptions {
	const options: CliOptions = {
		size: "medium",
		runs: 5,
		warmup: 1,
		cpu: 4,
		profile: false,
		headed: false,
		keepFixture: false,
		saveBaseline: false,
	};

	for (let index = 0; index < argv.length; index += 1) {
		const arg = argv[index];
		const next = () => {
			const value = argv[index + 1];
			if (!value || value.startsWith("--")) {
				throw new Error(`${arg} requires a value`);
			}
			index += 1;
			return value;
		};

		switch (arg) {
			case "--size": {
				const value = next();
				if (value !== "small" && value !== "medium" && value !== "large") {
					throw new Error("--size must be one of: small, medium, large");
				}
				options.size = value;
				break;
			}
			case "--runs":
				options.runs = parsePositiveInteger(next(), "--runs");
				break;
			case "--warmup":
				options.warmup = parseNonNegativeInteger(next(), "--warmup");
				break;
			case "--cpu":
				options.cpu = parsePositiveInteger(next(), "--cpu");
				break;
			case "--project":
				options.project = resolve(next());
				break;
			case "--output":
				options.output = resolve(next());
				break;
			case "--port":
				options.port = parsePort(next());
				break;
			case "--profile":
				options.profile = true;
				break;
			case "--headed":
				options.headed = true;
				break;
			case "--keep-fixture":
				options.keepFixture = true;
				break;
			case "--save-baseline":
				options.saveBaseline = true;
				break;
			case "--help":
				printHelp();
				process.exit(0);
				break;
			default:
				throw new Error(`Unknown option: ${arg}`);
		}
	}

	return options;
}

function parsePositiveInteger(value: string, label: string): number {
	const parsed = Number.parseInt(value, 10);
	if (!Number.isInteger(parsed) || parsed < 1) {
		throw new Error(`${label} must be a positive integer`);
	}
	return parsed;
}

function parseNonNegativeInteger(value: string, label: string): number {
	const parsed = Number.parseInt(value, 10);
	if (!Number.isInteger(parsed) || parsed < 0) {
		throw new Error(`${label} must be a non-negative integer`);
	}
	return parsed;
}

function parsePort(value: string): number {
	const parsed = Number.parseInt(value, 10);
	if (!Number.isInteger(parsed) || parsed < 1 || parsed > 65_535) {
		throw new Error("--port must be between 1 and 65535");
	}
	return parsed;
}

function printHelp() {
	console.log(`Usage: bun scripts/perf/web-e2e.ts [options]

Repeatable Backlog.md browser UI benchmark using Playwright and Chrome DevTools Protocol.

Options:
  --size <small|medium|large>  Synthetic fixture size (default: medium)
  --runs <n>                   Measured runs after warmup (default: 5)
  --warmup <n>                 Warmup runs excluded from summary (default: 1)
  --cpu <n>                    Chrome CPU throttling multiplier (default: 4)
  --profile                    Save one Chrome DevTools Performance trace
  --project <path>             Benchmark an existing Backlog project instead of a synthetic fixture
  --output <path>              Artifact directory (default: browser/perf/<timestamp>)
  --port <n>                   Preferred local server port (default: random free port)
  --headed                     Run Chromium headed
  --keep-fixture               Keep generated fixture directory
  --save-baseline              Also write browser/perf/baseline-<size>.json
  --help                       Show this help

Examples:
  bun run perf:web -- --size medium --runs 7 --cpu 4
  bun run perf:web:profile -- --size large --cpu 6
`);
}

async function createSyntheticProject(size: FixtureSize): Promise<{ path: string; taskCount: number }> {
	const taskCount = FIXTURE_TASK_COUNTS[size];
	const projectPath = await mkdtemp(join(tmpdir(), `backlog-perf-${size}-`));
	const backlogPath = join(projectPath, "backlog");

	await Promise.all([
		mkdir(join(backlogPath, "tasks"), { recursive: true }),
		mkdir(join(backlogPath, "drafts"), { recursive: true }),
		mkdir(join(backlogPath, "completed"), { recursive: true }),
		mkdir(join(backlogPath, "docs"), { recursive: true }),
		mkdir(join(backlogPath, "decisions"), { recursive: true }),
		mkdir(join(backlogPath, "milestones"), { recursive: true }),
		mkdir(join(backlogPath, "archive/tasks"), { recursive: true }),
		mkdir(join(backlogPath, "archive/drafts"), { recursive: true }),
		mkdir(join(backlogPath, "archive/milestones"), { recursive: true }),
	]);

	await writeFile(
		join(backlogPath, "config.yml"),
		`project_name: "Perf Fixture ${size}"
default_status: "To Do"
statuses: ["To Do", "In Progress", "Done"]
labels: ["perf", "frontend", "backend", "docs", "regression"]
milestones: ["m-1", "m-2", "m-3"]
definition_of_done: ["Benchmark fixture item"]
date_format: yyyy-mm-dd hh:mm
max_column_width: 20
default_editor: "vim"
auto_open_browser: false
default_port: 6420
remote_operations: false
auto_commit: false
zero_padded_ids: 0
bypass_git_hooks: true
check_active_branches: false
active_branch_days: 1
task_prefix: "back"
`,
	);
	await writeFile(join(backlogPath, "readme.md"), "# Perf fixture\n");

	for (let index = 1; index <= taskCount; index += 1) {
		const id = `BACK-${index}`;
		const padded = String(index).padStart(4, "0");
		const status = index % 9 === 0 ? "Done" : index % 4 === 0 ? "In Progress" : "To Do";
		const priority = index % 10 === 0 ? "high" : index % 3 === 0 ? "low" : "medium";
		const labels = ["perf", index % 2 === 0 ? "frontend" : "backend", index % 5 === 0 ? "regression" : "docs"];
		const milestone = `m-${(index % 3) + 1}`;
		const title = `Fixture task ${padded} ${status.toLowerCase()} ${priority}`;
		const fileName = `back-${index} - fixture-task-${padded}.md`;
		await writeFile(
			join(backlogPath, "tasks", fileName),
			`---
id: ${id}
title: ${title}
status: ${status}
assignee:
  - "@perf-${(index % 4) + 1}"
created_date: '2026-01-${String((index % 28) + 1).padStart(2, "0")} 09:00'
updated_date: '2026-01-${String((index % 28) + 1).padStart(2, "0")} 10:00'
labels:
${labels.map((label) => `  - ${label}`).join("\n")}
dependencies: []
priority: ${priority}
milestone: ${milestone}
ordinal: ${index * 1000}
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Synthetic task ${padded} used for repeatable web UI performance benchmarking. The body includes enough markdown to exercise preview, table cells, search indexing, and modal rendering without relying on repository-specific data.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Fixture acceptance criterion for task ${padded}
- [ ] #2 Searchable benchmark content ${status} ${priority}
<!-- AC:END -->
`,
		);
	}

	return { path: projectPath, taskCount };
}

async function getFreePort(): Promise<number> {
	return await new Promise((resolvePromise, rejectPromise) => {
		const server = createServer();
		server.unref();
		server.on("error", rejectPromise);
		server.listen(0, () => {
			const address = server.address();
			if (!address || typeof address === "string") {
				server.close(() => rejectPromise(new Error("Unable to resolve a free TCP port")));
				return;
			}
			const { port } = address;
			server.close(() => resolvePromise(port));
		});
	});
}

async function startBacklogServer(
	projectPath: string,
	preferredPort?: number,
): Promise<{ url: string; stop: () => Promise<void> }> {
	const bunExecutable = process.env.BUN_BIN || process.execPath;
	const port = preferredPort ?? (await getFreePort());
	const child = Bun.spawn({
		cmd: [bunExecutable, join(REPO_ROOT, "src/cli.ts"), "browser", "--no-open", "--port", String(port)],
		cwd: REPO_ROOT,
		stdout: "pipe",
		stderr: "pipe",
		env: {
			...process.env,
			BACKLOG_CWD: projectPath,
			NODE_ENV: "production",
		},
	});

	const logs: string[] = [];
	let resolved = false;
	let resolveUrl: (url: string) => void;
	let rejectUrl: (error: Error) => void;
	const urlPromise = new Promise<string>((resolvePromise, rejectPromise) => {
		resolveUrl = resolvePromise;
		rejectUrl = rejectPromise;
	});

	const consume = async (stream: ReadableStream<Uint8Array> | null, label: "stdout" | "stderr") => {
		if (!stream) return;
		const reader = stream.getReader();
		const decoder = new TextDecoder();
		let buffer = "";
		while (true) {
			const { done, value } = await reader.read();
			if (done) {
				buffer += decoder.decode();
				break;
			}
			buffer += decoder.decode(value, { stream: true });
			const lines = buffer.split(/\r?\n/);
			buffer = lines.pop() ?? "";
			for (const line of lines) {
				logs.push(`[${label}] ${line}`);
				const match = line.match(/running at (http:\/\/localhost:\d+)/);
				if (match?.[1] && !resolved) {
					resolved = true;
					resolveUrl(match[1]);
				}
			}
		}
	};

	void consume(child.stdout, "stdout");
	void consume(child.stderr, "stderr");

	void child.exited.then((code) => {
		if (!resolved) {
			resolved = true;
			rejectUrl(new Error(`Backlog browser exited before startup with code ${code}.\n${logs.join("\n")}`));
		}
	});

	const timeout = new Promise<string>((_, rejectPromise) => {
		setTimeout(() => rejectPromise(new Error(`Timed out waiting for Backlog browser.\n${logs.join("\n")}`)), 30_000);
	});
	const url = await Promise.race([urlPromise, timeout]);

	return {
		url,
		stop: async () => {
			child.kill("SIGTERM");
			const exited = child.exited.then(() => undefined);
			const killed = sleep(5_000).then(() => {
				child.kill("SIGKILL");
			});
			await Promise.race([exited, killed]);
		},
	};
}

async function configurePage(page: Page, cpuThrottle: number) {
	await page.addInitScript(() => {
		type Bucket = {
			count: number;
			total: number;
			max: number;
			entries: Array<Record<string, unknown>>;
		};

		const makeBucket = (): Bucket => ({ count: 0, total: 0, max: 0, entries: [] });
		const metrics = {
			lcp: null as number | null,
			cls: 0,
			longTasks: makeBucket(),
			longAnimationFrames: makeBucket(),
			events: makeBucket(),
		};
		const addEntry = (bucket: Bucket, entry: Record<string, unknown>, duration: number) => {
			bucket.count += 1;
			bucket.total += duration;
			bucket.max = Math.max(bucket.max, duration);
			bucket.entries.push(entry);
			bucket.entries.sort((left, right) => Number(right.duration ?? 0) - Number(left.duration ?? 0));
			bucket.entries = bucket.entries.slice(0, 20);
		};
		const observe = (type: string, callback: (entry: PerformanceEntry & Record<string, unknown>) => void) => {
			try {
				const observer = new PerformanceObserver((list) => {
					for (const entry of list.getEntries() as Array<PerformanceEntry & Record<string, unknown>>) {
						callback(entry);
					}
				});
				if (type === "event") {
					observer.observe({ type, buffered: true, durationThreshold: 16 } as PerformanceObserverInit);
					return;
				}
				observer.observe({ type, buffered: true });
			} catch {
				// Unsupported entry type in this browser/channel.
			}
		};

		observe("largest-contentful-paint", (entry) => {
			metrics.lcp = Number(entry.renderTime || entry.loadTime || entry.startTime || 0);
		});
		observe("layout-shift", (entry) => {
			if (!entry.hadRecentInput) {
				metrics.cls += Number(entry.value ?? 0);
			}
		});
		observe("longtask", (entry) => {
			const duration = Number(entry.duration ?? 0);
			addEntry(metrics.longTasks, { name: entry.name, startTime: entry.startTime, duration }, duration);
		});
		observe("long-animation-frame", (entry) => {
			const duration = Number(entry.duration ?? 0);
			const scripts = Array.isArray(entry.scripts)
				? entry.scripts.slice(0, 5).map((script: Record<string, unknown>) => ({
						sourceURL: script.sourceURL,
						duration: script.duration,
						invokerType: script.invokerType,
					}))
				: [];
			addEntry(metrics.longAnimationFrames, { startTime: entry.startTime, duration, scripts }, duration);
		});
		observe("event", (entry) => {
			const duration = Number(entry.duration ?? 0);
			addEntry(
				metrics.events,
				{
					name: entry.name,
					startTime: entry.startTime,
					duration,
					interactionId: entry.interactionId,
				},
				duration,
			);
		});

		Object.defineProperty(window, "__backlogPerfSnapshot", {
			value: () => JSON.parse(JSON.stringify(metrics)),
		});
	});

	const client = await page.context().newCDPSession(page);
	await client.send("Network.enable");
	await client.send("Network.setCacheDisabled", { cacheDisabled: true });
	await client.send("Emulation.setCPUThrottlingRate", { rate: cpuThrottle });
	await client.detach();
}

function watchApiTimings(page: Page): ApiTiming[] {
	const timings: ApiTiming[] = [];
	const starts = new Map<Request, number>();
	page.on("request", (request) => {
		const url = new URL(request.url());
		if (url.pathname.startsWith("/api/")) {
			starts.set(request, performance.now());
		}
	});
	page.on("response", (response) => {
		const request = response.request();
		const start = starts.get(request);
		if (start === undefined) return;
		const url = new URL(response.url());
		timings.push({
			path: `${url.pathname}${url.search}`,
			status: response.status(),
			durationMs: round(performance.now() - start),
		});
		starts.delete(request);
	});
	page.on("requestfailed", (request) => {
		starts.delete(request);
	});
	return timings;
}

async function runFlow(browser: Browser, baseUrl: string, options: CliOptions, index: number, warmup: boolean) {
	const context = await browser.newContext({
		viewport: { width: 1280, height: 720 },
		colorScheme: "light",
		deviceScaleFactor: 1,
	});
	const page = await context.newPage();
	await configurePage(page, options.cpu);
	const apiTimings = watchApiTimings(page);

	try {
		const timings = {} as RunTimings;

		timings.tasksLoadMs = await measure(async () => {
			await page.goto(`${baseUrl}/tasks`, { waitUntil: "domcontentloaded" });
			await page.getByRole("heading", { name: "All Tasks" }).waitFor({ state: "visible", timeout: 30_000 });
			await page.locator("tbody tr").first().waitFor({ state: "visible", timeout: 30_000 });
		});

		const searchTerm = await readFirstTaskSearchTerm(page);
		timings.searchMs = await measure(async () => {
			const searchResponse = page.waitForResponse(
				(response) => response.url().includes("/api/search") && response.status() === 200,
				{ timeout: 10_000 },
			);
			await page.getByPlaceholder("Search tasks").fill(searchTerm);
			await searchResponse;
			await page.locator("tbody tr", { hasText: searchTerm }).first().waitFor({ state: "visible", timeout: 10_000 });
		});

		timings.modalOpenMs = await measure(async () => {
			await page.locator("tbody tr", { hasText: searchTerm }).first().click();
			await page.getByRole("dialog").waitFor({ state: "visible", timeout: 10_000 });
		});
		await page.keyboard.press("Escape");
		await page.getByRole("dialog").waitFor({ state: "hidden", timeout: 10_000 });

		timings.boardLoadMs = await measure(async () => {
			await page.goto(`${baseUrl}/`, { waitUntil: "domcontentloaded" });
			await page.getByRole("heading", { name: "Kanban Board" }).waitFor({ state: "visible", timeout: 30_000 });
			await page.getByText("To Do").first().waitFor({ state: "visible", timeout: 30_000 });
		});

		timings.statisticsLoadMs = await measure(async () => {
			const statsResponse = page.waitForResponse(
				(response) => response.url().includes("/api/statistics") && response.status() === 200,
				{ timeout: 30_000 },
			);
			await page.goto(`${baseUrl}/statistics`, { waitUntil: "domcontentloaded" });
			await statsResponse;
			await page.getByText("Total Tasks").waitFor({ state: "visible", timeout: 30_000 });
		});

		await page.waitForTimeout(250);
		const browserMetrics = await page.evaluate(() => {
			const snapshot = (window as typeof window & { __backlogPerfSnapshot?: () => BrowserMetrics })
				.__backlogPerfSnapshot;
			return snapshot?.();
		});

		return {
			index,
			warmup,
			...timings,
			apiTimings,
			browserMetrics: browserMetrics ?? emptyBrowserMetrics(),
		};
	} finally {
		await context.close();
	}
}

async function startDevToolsTrace(page: Page, tracePath: string): Promise<{ stop: () => Promise<void> }> {
	const client = await page.context().newCDPSession(page);
	const tracingComplete = waitForTracingComplete(client);
	await client.send("Tracing.start", {
		categories: [
			"devtools.timeline",
			"disabled-by-default-devtools.timeline",
			"disabled-by-default-devtools.timeline.frame",
			"disabled-by-default-devtools.timeline.stack",
			"disabled-by-default-devtools.screenshot",
			"blink.user_timing",
			"loading",
			"latencyInfo",
			"v8.execute",
		].join(","),
		options: "sampling-frequency=10000",
		transferMode: "ReturnAsStream",
	});

	return {
		stop: async () => {
			await client.send("Tracing.end");
			const stream = await tracingComplete;
			const chunks: string[] = [];
			while (true) {
				const response = await client.send("IO.read", { handle: stream });
				chunks.push(response.data ?? "");
				if (response.eof) break;
			}
			await client.send("IO.close", { handle: stream });
			await writeFile(tracePath, chunks.join(""));
			await client.detach();
		},
	};
}

function waitForTracingComplete(client: CDPSession): Promise<string> {
	return new Promise((resolvePromise, rejectPromise) => {
		client.once("Tracing.tracingComplete", (event) => {
			const stream = (event as { stream?: string }).stream;
			if (!stream) {
				rejectPromise(new Error("Chrome tracing completed without a stream handle"));
				return;
			}
			resolvePromise(stream);
		});
	});
}

async function runProfileTrace(browser: Browser, baseUrl: string, options: CliOptions, tracePath: string) {
	const context = await browser.newContext({
		viewport: { width: 1280, height: 720 },
		colorScheme: "light",
		deviceScaleFactor: 1,
	});
	const page = await context.newPage();
	await configurePage(page, options.cpu);
	const trace = await startDevToolsTrace(page, tracePath);
	try {
		await runFlowInExistingPage(page, baseUrl);
	} finally {
		await trace.stop();
		await context.close();
	}
}

async function runFlowInExistingPage(page: Page, baseUrl: string) {
	await page.goto(`${baseUrl}/tasks`, { waitUntil: "domcontentloaded" });
	await page.getByRole("heading", { name: "All Tasks" }).waitFor({ state: "visible", timeout: 30_000 });
	await page.locator("tbody tr").first().waitFor({ state: "visible", timeout: 30_000 });
	const searchTerm = await readFirstTaskSearchTerm(page);
	const searchResponse = page.waitForResponse(
		(response) => response.url().includes("/api/search") && response.status() === 200,
		{ timeout: 10_000 },
	);
	await page.getByPlaceholder("Search tasks").fill(searchTerm);
	await searchResponse;
	await page.locator("tbody tr", { hasText: searchTerm }).first().waitFor({ state: "visible" });
	await page.locator("tbody tr", { hasText: searchTerm }).first().click();
	await page.getByRole("dialog").waitFor({ state: "visible" });
	await page.keyboard.press("Escape");
	await page.getByRole("dialog").waitFor({ state: "hidden" });
	await page.goto(`${baseUrl}/`, { waitUntil: "domcontentloaded" });
	await page.getByRole("heading", { name: "Kanban Board" }).waitFor({ state: "visible" });
	await page.goto(`${baseUrl}/statistics`, { waitUntil: "domcontentloaded" });
	await page.getByText("Total Tasks").waitFor({ state: "visible" });
	await page.waitForTimeout(250);
}

async function readFirstTaskSearchTerm(page: Page): Promise<string> {
	const firstRow = page.locator("tbody tr").first();
	const title = (await firstRow.locator("td").nth(1).textContent())?.replace(/\s+/g, " ").trim();
	if (title) {
		return title;
	}
	const id = (await firstRow.locator("td").first().textContent())?.replace(/\s+/g, " ").trim();
	if (id) {
		return id;
	}
	throw new Error("Unable to derive a search term from the first task row");
}

async function measure(action: () => Promise<void>): Promise<number> {
	const start = performance.now();
	await action();
	return round(performance.now() - start);
}

function summarizeRuns(runs: RunResult[]): Record<string, SummaryMetric> {
	const summary: Record<string, SummaryMetric> = {};
	for (const metric of BENCHMARK_METRICS) {
		summary[metric] = summarize(runs.map((run) => run[metric]));
	}
	summary.lcp = summarize(runs.map((run) => run.browserMetrics.lcp).filter((value): value is number => value !== null));
	summary.cls = summarize(runs.map((run) => run.browserMetrics.cls));
	summary.longTaskTotalMs = summarize(runs.map((run) => run.browserMetrics.longTasks.total));
	summary.longTaskMaxMs = summarize(runs.map((run) => run.browserMetrics.longTasks.max));
	summary.longAnimationFrameTotalMs = summarize(runs.map((run) => run.browserMetrics.longAnimationFrames.total));
	summary.eventMaxMs = summarize(runs.map((run) => run.browserMetrics.events.max));
	return summary;
}

function summarize(values: number[]): SummaryMetric {
	if (values.length === 0) {
		return { min: 0, p50: 0, p95: 0, max: 0, mean: 0 };
	}
	const sorted = [...values].sort((left, right) => left - right);
	const sum = sorted.reduce((total, value) => total + value, 0);
	return {
		min: round(sorted[0] ?? 0),
		p50: round(percentile(sorted, 0.5)),
		p95: round(percentile(sorted, 0.95)),
		max: round(sorted[sorted.length - 1] ?? 0),
		mean: round(sum / sorted.length),
	};
}

function percentile(sortedValues: number[], percentileValue: number): number {
	if (sortedValues.length === 0) return 0;
	const index = Math.min(sortedValues.length - 1, Math.ceil(sortedValues.length * percentileValue) - 1);
	return sortedValues[index] ?? 0;
}

function round(value: number): number {
	return Math.round(value * 10) / 10;
}

function emptyBrowserMetrics(): BrowserMetrics {
	return {
		lcp: null,
		cls: 0,
		longTasks: { count: 0, total: 0, max: 0, entries: [] },
		longAnimationFrames: { count: 0, total: 0, max: 0, entries: [] },
		events: { count: 0, total: 0, max: 0, entries: [] },
	};
}

function timestampForPath(date = new Date()): string {
	return date.toISOString().replace(/[:.]/g, "-");
}

function printSummary(summary: Record<string, SummaryMetric>, measuredRuns: number) {
	console.log(`\nMeasured runs: ${measuredRuns}`);
	console.log("\nMetric                         p50       p95       min       max      mean");
	console.log("-----------------------------------------------------------------------");
	for (const [name, metric] of Object.entries(summary)) {
		console.log(
			`${name.padEnd(28)} ${formatNumber(metric.p50).padStart(8)} ${formatNumber(metric.p95).padStart(9)} ${formatNumber(metric.min).padStart(9)} ${formatNumber(metric.max).padStart(9)} ${formatNumber(metric.mean).padStart(9)}`,
		);
	}
}

function formatNumber(value: number): string {
	return value.toFixed(1);
}

function sleep(ms: number): Promise<void> {
	return new Promise((resolvePromise) => setTimeout(resolvePromise, ms));
}

async function main() {
	const options = parseArgs(process.argv.slice(2));
	const outputDir = options.output ?? join(DEFAULT_OUTPUT_ROOT, timestampForPath());
	await mkdir(outputDir, { recursive: true });

	const fixture = options.project ? null : await createSyntheticProject(options.size);
	const projectPath = options.project ?? fixture?.path;
	if (!projectPath) {
		throw new Error("No project path available for benchmark");
	}

	const server = await startBacklogServer(projectPath, options.port);
	console.log(`Benchmarking ${server.url}`);
	console.log(`Project: ${projectPath}`);
	if (fixture) {
		console.log(`Synthetic fixture: ${fixture.taskCount} tasks (${options.size})`);
	}

	let browser: Browser | null = null;
	try {
		browser = await chromium.launch({ headless: !options.headed });
		const totalRuns = options.warmup + options.runs;
		const allRuns: RunResult[] = [];
		for (let index = 0; index < totalRuns; index += 1) {
			const warmup = index < options.warmup;
			const run = await runFlow(browser, server.url, options, index + 1, warmup);
			allRuns.push(run);
			const label = warmup ? "warmup" : "run";
			console.log(
				`${label} ${index + 1}/${totalRuns}: tasks=${run.tasksLoadMs}ms search=${run.searchMs}ms modal=${run.modalOpenMs}ms board=${run.boardLoadMs}ms stats=${run.statisticsLoadMs}ms`,
			);
		}

		const measuredRuns = allRuns.filter((run) => !run.warmup);
		const summary = summarizeRuns(measuredRuns);
		let tracePath: string | undefined;
		if (options.profile) {
			tracePath = join(outputDir, "chrome-trace.json");
			console.log(`\nCapturing Chrome DevTools trace: ${tracePath}`);
			await runProfileTrace(browser, server.url, options, tracePath);
		}

		const report: BenchmarkReport = {
			generatedAt: new Date().toISOString(),
			options,
			environment: {
				bun: Bun.version,
				platform: process.platform,
				arch: process.arch,
				nodeEnv: process.env.NODE_ENV ?? "",
			},
			projectPath,
			fixtureTaskCount: fixture?.taskCount ?? null,
			summary,
			runs: allRuns,
			artifacts: {
				outputDir,
				...(tracePath ? { tracePath } : {}),
			},
		};

		const reportPath = join(outputDir, "summary.json");
		await writeFile(reportPath, `${JSON.stringify(report, null, "\t")}\n`);
		if (options.saveBaseline) {
			const baselineName = options.project ? `baseline-${basename(projectPath)}.json` : `baseline-${options.size}.json`;
			await mkdir(DEFAULT_OUTPUT_ROOT, { recursive: true });
			await writeFile(join(DEFAULT_OUTPUT_ROOT, baselineName), `${JSON.stringify(report, null, "\t")}\n`);
		}

		printSummary(summary, measuredRuns.length);
		console.log(`\nArtifacts: ${outputDir}`);
		if (tracePath) {
			console.log(`Chrome trace: ${tracePath}`);
			console.log("Open it in Chrome DevTools > Performance > Load profile.");
		}
	} finally {
		await browser?.close();
		await server.stop();
		if (fixture && !options.keepFixture) {
			await rm(fixture.path, { recursive: true, force: true });
		} else if (fixture) {
			console.log(`Kept fixture: ${fixture.path}`);
		}
	}
}

main().catch((error) => {
	console.error(error instanceof Error ? error.message : error);
	process.exit(1);
});
