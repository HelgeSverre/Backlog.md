import { describe, expect, it } from "bun:test";
import { renderToString } from "react-dom/server";
import type { Task } from "../types";
import TaskCard from "../web/components/TaskCard";

describe("Web task card priority marker", () => {
	it("renders a priority dot instead of a left border accent", () => {
		const task: Task = {
			id: "TASK-123",
			title: "High priority task",
			status: "To Do",
			priority: "high",
			assignee: [],
			labels: [],
			dependencies: [],
			createdDate: "2025-01-01",
		};

		const html = renderToString(
			<TaskCard task={task} onUpdate={() => {}} onEdit={() => {}} />,
		);

		expect(html).toContain('data-slot="task-priority-indicator"');
		expect(html).toContain("bg-priority-high");
		expect(html).not.toContain("border-l-4");
	});
});
