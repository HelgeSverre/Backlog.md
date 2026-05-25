#!/usr/bin/env bun

const bunExecutable = process.env.BUN_BIN || process.execPath;
const browserArgs = process.argv.slice(2);

type ChildProcess = ReturnType<typeof Bun.spawn>;

type ManagedChild = {
	name: string;
	process: ChildProcess;
};

const children: ManagedChild[] = [];
let stopping = false;

function startChild(name: string, cmd: string[], env: NodeJS.ProcessEnv = process.env): ManagedChild {
	console.log(`dev:browser starting ${name}: ${cmd.join(" ")}`);
	const child = Bun.spawn({
		cmd,
		stdin: "inherit",
		stdout: "inherit",
		stderr: "inherit",
		env,
	});
	const managed = { name, process: child };
	children.push(managed);
	return managed;
}

function stopChildren(signal: NodeJS.Signals = "SIGTERM") {
	if (stopping) return;
	stopping = true;
	for (const child of children) {
		try {
			child.process.kill(signal);
		} catch {
			// Process may have already exited.
		}
	}
}

for (const signal of ["SIGINT", "SIGTERM"] as const) {
	process.on(signal, () => {
		console.log(`\ndev:browser received ${signal}; stopping dev processes...`);
		stopChildren(signal);
	});
}

console.log("dev:browser Bun fullstack dev server: NODE_ENV=development + --hot");
console.log("dev:browser Tailwind CSS watcher: src/web/styles/source.css -> src/web/styles/style.css");

const tailwind = startChild("Tailwind CSS", [
	bunExecutable,
	"./node_modules/@tailwindcss/cli/dist/index.mjs",
	"-i",
	"src/web/styles/source.css",
	"-o",
	"src/web/styles/style.css",
	"--watch=always",
	"--minify",
]);

const browser = startChild("Backlog browser", [bunExecutable, "--hot", "src/cli.ts", "browser", ...browserArgs], {
	...process.env,
	NODE_ENV: "development",
});

const firstExit = await Promise.race(
	[tailwind, browser].map(async (child) => ({
		name: child.name,
		code: await child.process.exited,
	})),
);

if (!stopping) {
	const code = firstExit.code ?? 1;
	console.error(`dev:browser ${firstExit.name} exited with code ${code}; stopping remaining processes.`);
	stopChildren("SIGTERM");
	await Promise.allSettled(children.map((child) => child.process.exited));
	process.exit(code === 0 ? 1 : code);
}

await Promise.allSettled(children.map((child) => child.process.exited));
