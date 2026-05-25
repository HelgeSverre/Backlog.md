import { afterEach, beforeEach, describe, expect, it } from "bun:test";
import { FileSystem } from "../file-system/operations.ts";
import { BacklogServer } from "../server/index.ts";
import { createUniqueTestDir, safeCleanup } from "./test-utils.ts";

let TEST_DIR: string;
let filesystem: FileSystem;
const servers: BacklogServer[] = [];

async function startServer(port?: number): Promise<BacklogServer> {
	const server = new BacklogServer(TEST_DIR);
	servers.push(server);
	await server.start(port, false);
	return server;
}

describe("BacklogServer port selection", () => {
	beforeEach(async () => {
		TEST_DIR = createUniqueTestDir("server-port");
		filesystem = new FileSystem(TEST_DIR);
		await filesystem.ensureBacklogStructure();
		await filesystem.saveConfig({
			projectName: "Server Port",
			statuses: ["To Do", "In Progress", "Done"],
			labels: [],
			milestones: [],
			dateFormat: "YYYY-MM-DD",
			remoteOperations: false,
			autoOpenBrowser: false,
		});
	});

	afterEach(async () => {
		for (const server of servers.splice(0).reverse()) {
			await server.stop();
		}
		await safeCleanup(TEST_DIR);
	});

	it("uses another available port when the requested port is occupied", async () => {
		const first = await startServer(0);
		const occupiedPort = first.getPort();
		if (occupiedPort === null) throw new Error("Expected first server to bind a port");

		const second = await startServer(occupiedPort);
		const secondPort = second.getPort();

		expect(secondPort).not.toBeNull();
		expect(secondPort).not.toBe(occupiedPort);
		expect(secondPort).toBeGreaterThan(0);
	});

	it("uses configured defaultPort as the preferred starting port", async () => {
		const first = await startServer(0);
		const occupiedPort = first.getPort();
		if (occupiedPort === null) throw new Error("Expected first server to bind a port");

		const config = await filesystem.loadConfig();
		if (!config) throw new Error("Expected test config to exist");
		await filesystem.saveConfig({ ...config, defaultPort: occupiedPort });

		const second = await startServer();
		const secondPort = second.getPort();

		expect(secondPort).not.toBeNull();
		expect(secondPort).not.toBe(occupiedPort);
		expect(secondPort).toBeGreaterThan(0);
	});
});
