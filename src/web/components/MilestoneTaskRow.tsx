import React from "react";
import type { Task } from "../../types";

interface MilestoneTaskRowProps {
	task: Task;
	isDone: boolean;
	statusBadgeClass: string;
	priorityBadgeClass: string;
	onEditTask: (task: Task) => void;
	onDragStart: (event: React.DragEvent, task: Task) => void;
	onDragEnd: (event: React.DragEvent) => void;
}

const DragHandle = () => (
	<svg className="h-4 w-4 cursor-grab text-foreground-subtle active:cursor-grabbing" viewBox="0 0 24 24" fill="currentColor">
		<circle cx="9" cy="6" r="1.5" />
		<circle cx="15" cy="6" r="1.5" />
		<circle cx="9" cy="12" r="1.5" />
		<circle cx="15" cy="12" r="1.5" />
		<circle cx="9" cy="18" r="1.5" />
		<circle cx="15" cy="18" r="1.5" />
	</svg>
);

const MilestoneTaskRow: React.FC<MilestoneTaskRowProps> = ({
	task,
	isDone,
	statusBadgeClass,
	priorityBadgeClass,
	onEditTask,
	onDragStart,
	onDragEnd,
}) => (
	<div
		draggable
		onDragStart={(event) => onDragStart(event, task)}
		onDragEnd={onDragEnd}
		onClick={() => onEditTask(task)}
		className="group grid grid-cols-[auto_auto_1fr_auto_auto] items-center gap-3 px-3 py-2.5 transition-colors cursor-pointer hover:bg-surface-muted"
	>
		<div className="w-6 flex justify-center opacity-40 group-hover:opacity-100 transition-opacity">
			<DragHandle />
		</div>

		<div className={`w-24 text-xs font-mono text-foreground-subtle whitespace-nowrap ${isDone ? "opacity-60" : ""}`}>
			{task.id}
		</div>

		<div className={`min-w-0 overflow-hidden ${isDone ? "opacity-60" : ""}`}>
			<span
				className={`text-sm truncate block whitespace-nowrap ${
					isDone ? "line-through text-foreground-subtle" : "text-foreground"
				}`}
			>
				{task.title}
			</span>
		</div>

		<div className="w-24 flex justify-center">
			<span className={`text-[11px] px-2 py-0.5 rounded-full font-medium ${statusBadgeClass}`}>{task.status}</span>
		</div>

		<div className="w-20 flex justify-center">
			{task.priority ? (
				<span className={`text-[11px] px-2 py-0.5 rounded-full font-medium ${priorityBadgeClass}`}>
					{task.priority}
				</span>
			) : (
				<span className="text-xs text-foreground-subtle">—</span>
			)}
		</div>
	</div>
);

export default MilestoneTaskRow;
