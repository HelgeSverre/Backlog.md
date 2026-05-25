import React, {useCallback, useMemo, useState} from "react";
import {Link} from "react-router-dom";
import Fuse from "fuse.js";
import {apiClient} from "../lib/api";
import {buildMilestoneBuckets, collectArchivedMilestoneKeys, isDoneStatus} from "../utils/milestones";
import {type Milestone, type MilestoneBucket, type Task} from "../../types";
import MilestoneTaskRow from "./MilestoneTaskRow";
import Modal from "./Modal";

interface MilestoneSearchEntry {
    id: string;
    title: string;
}

const rebuildFilteredBucket = (
    bucket: MilestoneBucket,
    filteredTasks: Task[],
    statuses: string[],
): MilestoneBucket => {
    const counts: Record<string, number> = {};
    for (const status of statuses) {
        counts[status] = 0;
    }
    for (const task of filteredTasks) {
        const status = task.status ?? "";
        counts[status] = (counts[status] ?? 0) + 1;
    }

    const doneCount = filteredTasks.filter((task) => isDoneStatus(task.status)).length;
    const progress = filteredTasks.length > 0 ? Math.round((doneCount / filteredTasks.length) * 100) : 0;

    return {
        ...bucket,
        tasks: filteredTasks,
        statusCounts: counts,
        total: filteredTasks.length,
        doneCount,
        progress,
    };
};

interface MilestonesPageProps {
    tasks: Task[];
    statuses: string[];
    milestoneEntities: Milestone[];
    archivedMilestones: Milestone[];
    onEditTask: (task: Task) => void;
    onRefreshData?: () => Promise<void>;
}

const MilestonesPage: React.FC<MilestonesPageProps> = ({
                                                           tasks,
                                                           statuses,
                                                           milestoneEntities,
                                                           archivedMilestones,
                                                           onEditTask,
                                                           onRefreshData,
                                                       }) => {
    const [newMilestone, setNewMilestone] = useState("");
    const [error, setError] = useState<string | null>(null);
    const [success, setSuccess] = useState<string | null>(null);
    const [isSaving, setIsSaving] = useState(false);
    const [showAddModal, setShowAddModal] = useState(false);
    const [expandedBuckets, setExpandedBuckets] = useState<Record<string, boolean>>({});
    const [draggedTask, setDraggedTask] = useState<Task | null>(null);
    const [dropTargetKey, setDropTargetKey] = useState<string | null>(null);
    const [showAllUnassigned, setShowAllUnassigned] = useState(false);
    const [showCompleted, setShowCompleted] = useState(false);
    const [archivingMilestoneKey, setArchivingMilestoneKey] = useState<string | null>(null);
    const [searchQuery, setSearchQuery] = useState("");

    const archivedMilestoneIds = useMemo(
        () => collectArchivedMilestoneKeys(archivedMilestones, milestoneEntities),
        [archivedMilestones, milestoneEntities],
    );
    const buckets = useMemo(
        () => buildMilestoneBuckets(tasks, milestoneEntities, statuses, {archivedMilestoneIds, archivedMilestones}),
        [tasks, milestoneEntities, statuses, archivedMilestoneIds, archivedMilestones],
    );
    const searchQueryTrimmed = searchQuery.trim();
    const isSearchActive = searchQueryTrimmed.length > 0;
    const defaultExpandedByBucketKey = useMemo(() => {
        const map: Record<string, boolean> = {};
        for (const bucket of buckets) {
            map[bucket.key] = bucket.total > 0 && bucket.total <= 8;
        }
        return map;
    }, [buckets]);
    const visibleBuckets = useMemo(() => {
        if (!isSearchActive) {
            return buckets;
        }

        const searchableTasks: MilestoneSearchEntry[] = buckets.flatMap((bucket) =>
            bucket.tasks.map((task) => ({
                id: task.id,
                title: task.title,
            })),
        );
        if (searchableTasks.length === 0) {
            return buckets.map((bucket) => rebuildFilteredBucket(bucket, [], statuses));
        }
        const normalizedQuery = searchQueryTrimmed.toLowerCase();
        const exactIdMatches = searchableTasks.filter((task) => task.id.toLowerCase() === normalizedQuery);
        const matchedTaskIds =
            exactIdMatches.length > 0
                ? new Set(exactIdMatches.map((task) => task.id))
                : (() => {
                    const fuse = new Fuse(searchableTasks, {
                        threshold: 0.35,
                        ignoreLocation: true,
                        minMatchCharLength: 2,
                        keys: [
                            {name: "title", weight: 0.55},
                            {name: "id", weight: 0.45},
                        ],
                    });
                    const matches = fuse.search(searchQueryTrimmed);
                    return new Set(matches.map((match) => match.item.id));
                })();

        return buckets.map((bucket) => {
            const filteredTasks = bucket.tasks.filter((task) => matchedTaskIds.has(task.id));
            return rebuildFilteredBucket(bucket, filteredTasks, statuses);
        });
    }, [buckets, isSearchActive, searchQueryTrimmed, statuses]);

    // Separate buckets into categories and sort by ID descending
    const {unassignedBucket, activeMilestones, completedMilestones} = useMemo(() => {
        // Sort milestones by ID descending (newest first - IDs are sequential m-0, m-1, etc.)
        const sortByIdDesc = (a: MilestoneBucket, b: MilestoneBucket) => {
            const aMilestone = a.milestone ?? "";
            const bMilestone = b.milestone ?? "";
            const aMatch = aMilestone.match(/^m-(\d+)/);
            const bMatch = bMilestone.match(/^m-(\d+)/);
            const aNum = aMatch?.[1] ? Number.parseInt(aMatch[1], 10) : -1;
            const bNum = bMatch?.[1] ? Number.parseInt(bMatch[1], 10) : -1;
            return bNum - aNum;
        };

        const unassigned = visibleBuckets.find((b) => b.isNoMilestone);
        const activeWithTasks = visibleBuckets.filter((b) => !b.isNoMilestone && !b.isCompleted && b.total > 0);
        const empty = visibleBuckets.filter((b) => !b.isNoMilestone && !b.isCompleted && b.total === 0);
        const completed = visibleBuckets.filter((b) => !b.isNoMilestone && b.isCompleted);

        // Sort each group by ID descending, then combine (active with tasks first, then empty)
        const sortedActive = [...activeWithTasks].sort(sortByIdDesc);
        const sortedEmpty = [...empty].sort(sortByIdDesc);
        const sortedCompleted = [...completed].sort(sortByIdDesc);

        return {
            unassignedBucket: unassigned,
            activeMilestones: [...sortedActive, ...sortedEmpty],
            completedMilestones: sortedCompleted,
        };
    }, [visibleBuckets]);

    // Drag and drop handlers
    const handleDragStart = useCallback((e: React.DragEvent, task: Task) => {
        setDraggedTask(task);
        e.dataTransfer.effectAllowed = "move";
        e.dataTransfer.setData("text/plain", task.id);
        // Add dragging class for visual feedback
        if (e.currentTarget instanceof HTMLElement) {
            e.currentTarget.style.opacity = "0.5";
        }
    }, []);

    const handleDragEnd = useCallback((e: React.DragEvent) => {
        setDraggedTask(null);
        setDropTargetKey(null);
        if (e.currentTarget instanceof HTMLElement) {
            e.currentTarget.style.opacity = "1";
        }
    }, []);

    const handleDragOver = useCallback((e: React.DragEvent, bucketKey: string) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = "move";
        setDropTargetKey(bucketKey);
    }, []);

    const handleDragLeave = useCallback(() => {
        setDropTargetKey(null);
    }, []);

    const handleDrop = useCallback(async (e: React.DragEvent, targetMilestone: string | undefined) => {
        e.preventDefault();
        setDropTargetKey(null);

        if (!draggedTask) return;

        // Don't do anything if dropping on same milestone
        if (draggedTask.milestone === targetMilestone) {
            setDraggedTask(null);
            return;
        }

        try {
            await apiClient.updateTask(draggedTask.id, {milestone: targetMilestone});
            if (onRefreshData) {
                await onRefreshData();
            }
        } catch (err) {
            console.error("Failed to update task milestone:", err);
        }

        setDraggedTask(null);
    }, [draggedTask, onRefreshData]);

    const handleNewMilestoneChange = (value: string) => {
        setNewMilestone(value);
        if (error) setError(null);
        if (success) setSuccess(null);
    };

    const closeAddModal = () => {
        setShowAddModal(false);
        setNewMilestone("");
        setError(null);
    };

    const handleAddMilestone = async (event?: React.FormEvent<HTMLFormElement>) => {
        event?.preventDefault();
        const value = newMilestone.trim();
        if (!value) {
            setError("Milestone name cannot be empty.");
            setSuccess(null);
            return;
        }

        setIsSaving(true);
        setError(null);
        setSuccess(null);
        try {
            await apiClient.createMilestone(value);
            setNewMilestone("");
            setSuccess(`Added milestone "${value}"`);
            setShowAddModal(false);
            if (onRefreshData) {
                await onRefreshData();
            }
            setTimeout(() => setSuccess(null), 3000);
        } catch (err) {
            console.error("Failed to add milestone:", err);
            setError(err instanceof Error ? err.message : "Failed to add milestone.");
        } finally {
            setIsSaving(false);
        }
    };

    const handleArchiveMilestone = useCallback(
        async (bucket: MilestoneBucket) => {
            if (!bucket.milestone) return;

            const label = bucket.label || bucket.milestone;
            const confirmed = window.confirm(
                `Archive milestone "${label}"? This moves it to backlog/archive/milestones and hides it from the milestones view.`,
            );
            if (!confirmed) return;

            setArchivingMilestoneKey(bucket.key);
            setError(null);
            setSuccess(null);
            try {
                await apiClient.archiveMilestone(bucket.milestone);
                setSuccess(`Archived milestone "${label}"`);
                if (onRefreshData) {
                    await onRefreshData();
                }
                setTimeout(() => setSuccess(null), 3000);
            } catch (err) {
                console.error("Failed to archive milestone:", err);
                setError(err instanceof Error ? err.message : "Failed to archive milestone.");
            } finally {
                setArchivingMilestoneKey(null);
            }
        },
        [onRefreshData],
    );

    const getStatusBadgeClass = (status?: string | null) => {
        const normalized = (status ?? "").toLowerCase();
        if (normalized.includes("done") || normalized.includes("complete")) {
            return "bg-status-done-soft text-status-done";
        }
        if (normalized.includes("progress")) {
            return "bg-status-in-progress-soft text-status-in-progress";
        }
        return "bg-surface-muted text-foreground-muted";
    };

    const getPriorityBadgeClass = (priority?: string) => {
        switch (priority?.toLowerCase()) {
            case "high":
                return "bg-priority-high-soft text-priority-high";
            case "medium":
                return "bg-priority-medium-soft text-priority-medium";
            case "low":
                return "bg-priority-low-soft text-priority-low";
            default:
                return "";
        }
    };

    const getStatusDotColor = (status?: string | null) => {
        const normalized = (status ?? "").toLowerCase();
        if (normalized.includes("done") || normalized.includes("complete")) return "#10b981";
        if (normalized.includes("progress")) return "#3b82f6";
        return "#6b7280";
    };

    const getInlineStatusClass = (status: string) => {
        const normalized = status.toLowerCase();
        if (normalized.includes("done") || normalized.includes("complete")) return "text-status-done";
        if (normalized.includes("progress")) return "text-status-in-progress";
        return "text-foreground-muted";
    };

    const getSortedTasks = (bucketTasks: Task[]) => {
        return bucketTasks.slice().sort((a, b) => {
            // Done tasks go to the bottom
            const aDone = isDoneStatus(a.status);
            const bDone = isDoneStatus(b.status);
            if (aDone !== bDone) return aDone ? 1 : -1;
            // Sort by created date descending (newest first)
            const aDate = a.createdDate ?? "";
            const bDate = b.createdDate ?? "";
            return bDate.localeCompare(aDate);
        });
    };

    const safeIdSegment = (value: string) => value.replace(/[^a-zA-Z0-9_-]/g, "-");

    // Render a milestone card (drop target)
    const renderMilestoneCard = (bucket: MilestoneBucket, isEmpty: boolean) => {
        const progress = bucket.total > 0 ? Math.round((bucket.doneCount / bucket.total) * 100) : 0;
        const defaultExpanded = defaultExpandedByBucketKey[bucket.key] ?? (bucket.total > 0 && bucket.total <= 8);
        const isExpanded = expandedBuckets[bucket.key] ?? defaultExpanded;
        const listId = `milestone-${safeIdSegment(bucket.key)}`;
        const sortedTasks = getSortedTasks(bucket.tasks);
        const isDropTarget = dropTargetKey === bucket.key;
        const isDragging = draggedTask !== null;
        const isArchiving = archivingMilestoneKey === bucket.key;

        return (
            <div
                key={bucket.key}
                className={`rounded-lg border-2 transition-all duration-200 ${
                    isDropTarget
                        ? "border-brand bg-brand-soft scale-[1.01]"
                        : isDragging
                            ? "border-dashed border-border-strong bg-surface"
                            : "border-border bg-surface"
                }`}
                onDragOver={(e) => handleDragOver(e, bucket.key)}
                onDragLeave={handleDragLeave}
                onDrop={(e) => handleDrop(e, bucket.milestone)}
            >
                <div className="  px-5 py-4 ">
                    {/* Header row */}
                    <div className="flex items-center justify-between gap-4">
                        <h3 className="text-base font-semibold text-foreground truncate">
                            {bucket.label}
                        </h3>
                        {isEmpty ? (
                            <span className="text-sm text-foreground-subtle">
								{isDragging ? "Drop here" : "No tasks"}
							</span>
                        ) : (
                            <div className="flex items-center gap-3">
								<span className="text-sm text-foreground-subtle">
									{bucket.total} task{bucket.total === 1 ? "" : "s"}
								</span>
                                <span className="text-lg font-bold text-success">
									{progress}%
								</span>
                            </div>
                        )}
                    </div>

                    {/* Progress bar - only for non-empty */}
                    {!isEmpty && (
                        <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-surface-muted-strong">
                            <div className="h-full bg-success transition-all duration-300"
                                 style={{width: `${progress}%`}} />
                        </div>
                    )}

                    {/* Status breakdown - only for non-empty */}
                    {!isEmpty && (
                        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
                            {statuses.map((status) => {
                                const count = bucket.statusCounts[status] ?? 0;
                                if (count === 0) return null;
                                return (
                                    <span key={status}
                                          className={`inline-flex items-center gap-1.5 ${getInlineStatusClass(status)}`}>
										<span className="h-2 w-2 rounded-full"
                                              style={{backgroundColor: getStatusDotColor(status)}} />
                                        {count} {status}
									</span>
                                );
                            })}
                        </div>
                    )}

                    {/* Actions */}
                    <div className="mt-4 flex items-center justify-between gap-3 border-t border-border pt-4 ">
                        <div className="flex items-center gap-2">
                            <Link
                                to={`/?lane=milestone&milestone=${encodeURIComponent(bucket.milestone ?? "")}`}
                                className="inline-flex items-center gap-1.5 rounded-md border border-border-strong bg-surface px-3 py-1.5 text-xs font-medium text-foreground-muted transition-colors hover:bg-surface-muted"
                            >
                                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                                          d="M9 17V7m0 10a2 2 0 01-2 2H5a2 2 0 01-2-2V7a2 2 0 012-2h2a2 2 0 012 2m0 10a2 2 0 002 2h2a2 2 0 002-2M9 7a2 2 0 012-2h2a2 2 0 012 2m0 10V7m0 10a2 2 0 002 2h2a2 2 0 002-2V7a2 2 0 00-2-2h-2a2 2 0 00-2 2" />
                                </svg>
                                Board
                            </Link>
                            <Link
                                to={`/tasks?milestone=${encodeURIComponent(bucket.milestone ?? "")}`}
                                className="inline-flex items-center gap-1.5 rounded-md border border-border-strong bg-surface px-3 py-1.5 text-xs font-medium text-foreground-muted transition-colors hover:bg-surface-muted"
                            >
                                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                                          d="M4 6h16M4 10h16M4 14h16M4 18h16" />
                                </svg>
                                List
                            </Link>
                            <button
                                type="button"
                                onClick={() => handleArchiveMilestone(bucket)}
                                disabled={isArchiving}
                                className="inline-flex items-center gap-1.5 rounded-md border border-danger-soft bg-danger-soft px-3 py-1.5 text-xs font-medium text-danger transition-colors hover:bg-danger-soft/80 disabled:opacity-60"
                            >
                                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                                          d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4" />
                                </svg>
                                {isArchiving ? "Archiving..." : "Archive"}
                            </button>
                        </div>
                        <button
                            type="button"
                            aria-expanded={isExpanded}
                            aria-controls={listId}
                            onClick={() => setExpandedBuckets((c) => ({...c, [bucket.key]: !isExpanded}))}
                            className="inline-flex items-center gap-1 text-xs font-medium text-foreground-subtle transition-colors hover:text-foreground"
                        >
                            {isExpanded ? "Hide" : "Show"} tasks
                            <svg className={`w-4 h-4 transition-transform ${isExpanded ? "rotate-180" : ""}`}
                                 fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                            </svg>
                        </button>
                    </div>

                    {/* Task list */}
                    {isExpanded && !isEmpty && (
                        <div id={listId} className="mt-4 rounded-md border border-border overflow-hidden">
                            <div className="divide-y divide-border">
                                {sortedTasks.slice(0, 10).map((task) => {
                                    return (
                                        <MilestoneTaskRow
                                            key={task.id}
                                            task={task}
                                            isDone={isDoneStatus(task.status)}
                                            statusBadgeClass={getStatusBadgeClass(task.status)}
                                            priorityBadgeClass={getPriorityBadgeClass(task.priority)}
                                            onEditTask={onEditTask}
                                            onDragStart={handleDragStart}
                                            onDragEnd={handleDragEnd}
                                        />
                                    );
                                })}
                            </div>
                            {sortedTasks.length > 10 && (
                                <div className="px-3 py-2 text-xs text-foreground-subtle border-t border-border">
                                    <Link to={`/tasks?milestone=${encodeURIComponent(bucket.milestone ?? "")}`}
                                          className="text-brand hover:underline">
                                        View all {sortedTasks.length} tasks →
                                    </Link>
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </div>
        );
    };

    // Render unassigned tasks section with table layout
    const renderUnassignedSection = () => {
        if (!unassignedBucket || (!isSearchActive && unassignedBucket.total === 0)) return null;

        const sortedActiveTasks = getSortedTasks(unassignedBucket.tasks.filter((task) => !isDoneStatus(task.status)));
        const isExpanded = expandedBuckets["__unassigned"] ?? true;
        const displayTasks = showAllUnassigned ? sortedActiveTasks : sortedActiveTasks.slice(0, 12);
        const hasMore = sortedActiveTasks.length > 12;
        const hasActiveUnassignedTasks = sortedActiveTasks.length > 0;

        return (
            <div
                className="mb-8 rounded-lg border border-border-strong bg-surface-muted transition-colors duration-200 ">
                <div className="px-5 py-4">
                    {/* Header */}
                    <div className="flex items-center justify-between gap-4 ">
                        <div className="flex items-center gap-2">
                            <svg className="h-4 w-4 text-foreground-subtle" fill="none" stroke="currentColor"
                                 viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                                      d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                            <h3 className="text-base font-semibold text-foreground">
                                Unassigned tasks
                            </h3>
                            <span className="text-sm text-foreground-subtle">
								({sortedActiveTasks.length})
							</span>
                        </div>
                        <button
                            type="button"
                            onClick={() => setExpandedBuckets((c) => ({...c, "__unassigned": !isExpanded}))}
                            className="inline-flex items-center gap-1 text-xs font-medium text-foreground-subtle hover:text-foreground"
                        >
                            {isExpanded ? "Collapse" : "Expand"}
                            <svg className={`w-4 h-4 transition-transform ${isExpanded ? "rotate-180" : ""}`}
                                 fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                            </svg>
                        </button>
                    </div>

                    {isExpanded && (
                        <div className="mt-4  ">
                            {hasActiveUnassignedTasks ? (
                                <>
                                    {/* Table */}
                                    <div
                                        className="rounded-md  border border-border-strong  overflow-hidden bg-surface">
                                        {/* Table header */}
                                        <div
                                            className="grid grid-cols-[auto_auto_1fr_auto_auto] gap-3 px-3 py-2 bg-surface-muted border-b border-border text-xs font-medium text-foreground-subtle uppercase tracking-wider">
                                            <div className="w-6" />
                                            {/* Drag handle column */}
                                            <div className="w-24">ID</div>
                                            <div>Title</div>
                                            <div className="text-center w-24">Status</div>
                                            <div className="text-center w-20">Priority</div>
                                        </div>

                                        {/* Table rows */}
                                        <div className="divide-y divide-border">
                                            {displayTasks.map((task) => (
                                                <MilestoneTaskRow
                                                    key={task.id}
                                                    task={task}
                                                    isDone={isDoneStatus(task.status)}
                                                    statusBadgeClass={getStatusBadgeClass(task.status)}
                                                    priorityBadgeClass={getPriorityBadgeClass(task.priority)}
                                                    onEditTask={onEditTask}
                                                    onDragStart={handleDragStart}
                                                    onDragEnd={handleDragEnd}
                                                />
                                            ))}
                                        </div>

                                        {/* Footer with show more/less */}
                                        {hasMore && (
                                            <div className="border-t border-border bg-surface-muted px-3 py-2 text-xs">
                                                <button
                                                    type="button"
                                                    onClick={() => setShowAllUnassigned(!showAllUnassigned)}
                                                    className="text-brand hover:underline"
                                                >
                                                    {showAllUnassigned
                                                        ? "Show less ↑"
                                                        : `Show all ${sortedActiveTasks.length} tasks ↓`}
                                                </button>
                                            </div>
                                        )}
                                    </div>

                                    {/* Hint */}
                                    <p className="mt-3 text-xs text-foreground-subtle">
                                        Drag tasks to a milestone below to assign them
                                    </p>
                                </>
                            ) : (
                                <p className="rounded-md border border-dashed border-border-strong bg-surface/70 px-4 py-3 text-sm text-foreground-subtle">
                                    {isSearchActive
                                        ? "No matching unassigned tasks."
                                        : "No active unassigned tasks. Completed tasks are hidden."}
                                </p>
                            )}
                        </div>
                    )}
                </div>
            </div>
        );
    };

    const hasSearchMatches = visibleBuckets.some((bucket) => bucket.total > 0);
    const showSearchNoMatchHint = isSearchActive && !hasSearchMatches;
    const noMilestones = !isSearchActive && activeMilestones.length === 0 && completedMilestones.length === 0;

    return (
        <div className="w-full px-4 py-8 transition-colors duration-200">
            {/* Header */}
            <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
                <div className="flex flex-wrap items-center gap-4">
                    <h1 className="text-2xl font-bold text-foreground">Milestones</h1>
                    <div className="relative w-full min-w-[240px] max-w-[420px]">
						<span
                            className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-foreground-subtle">
							<svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
								<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                                      d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
							</svg>
						</span>
                        <label htmlFor="milestones-search" className="sr-only">
                            Search milestones
                        </label>
                        <input
                            id="milestones-search"
                            type="text"
                            value={searchQuery}
                            onInput={(event) => setSearchQuery((event.target as HTMLInputElement).value)}
                            placeholder="Search by task ID or title"
                            aria-label="Search milestones"
                            className="w-full pl-10 pr-10 py-2 border border-border-strong rounded-lg bg-surface text-sm text-foreground placeholder-foreground-subtle focus:outline-none focus:ring-2 focus:ring-focus focus:border-transparent transition-colors duration-200"
                        />
                        {isSearchActive && (
                            <button
                                type="button"
                                onClick={() => setSearchQuery("")}
                                aria-label="Clear milestone search"
                                className="absolute inset-y-0 right-0 flex items-center pr-3 text-foreground-subtle hover:text-foreground-muted"
                            >
                                <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                                          d="M6 18L18 6M6 6l12 12" />
                                </svg>
                            </button>
                        )}
                    </div>
                </div>
                <div className="flex items-center gap-3">
                    {success && (
                        <span className="inline-flex items-center gap-1.5 text-sm text-success">
							<svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
								<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
							</svg>
                            {success}
						</span>
                    )}
                    {error && (
                        <span className="inline-flex items-center gap-1.5 text-sm text-danger">
							<svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
								<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                                      d="M12 9v4m0 4h.01M5.07 19h13.86a2 2 0 001.74-3L13.74 4a2 2 0 00-3.48 0L3.33 16a2 2 0 001.74 3z" />
							</svg>
                            {error}
						</span>
                    )}
                    <button
                        type="button"
                        onClick={() => setShowAddModal(true)}
                        className="inline-flex items-center rounded-md bg-brand px-4 py-2 text-sm font-medium text-foreground-inverse transition-colors hover:bg-brand-emphasis focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-focus focus:ring-offset-canvas"
                    >
                        + Add milestone
                    </button>
                </div>
            </div>

            {/* Search no-match hint */}
            {showSearchNoMatchHint && (
                <div
                    className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-md border border-warning-soft bg-warning-soft px-4 py-3">
                    <p className="text-sm text-warning">
                        No milestones or tasks match &quot;{searchQueryTrimmed}&quot;.
                    </p>
                    <button
                        type="button"
                        onClick={() => setSearchQuery("")}
                        className="rounded-md border border-warning-soft px-3 py-1.5 text-xs font-medium text-warning transition-colors hover:bg-warning-soft/80"
                    >
                        Clear search
                    </button>
                </div>
            )}

            {/* Unassigned tasks */}
            {renderUnassignedSection()}

            {/* Active milestones */}
            {activeMilestones.length > 0 && (
                <div className="space-y-4">
                    {activeMilestones.map((bucket) => renderMilestoneCard(bucket, bucket.total === 0))}
                </div>
            )}

            {/* Completed milestones */}
            {completedMilestones.length > 0 && (
                <div className="mt-8">
                    {isSearchActive ? (
                        <div className="inline-flex items-center gap-2 text-sm font-medium text-foreground-muted">
                            <span>Completed milestones</span>
                            <span className="text-xs text-foreground-subtle">({completedMilestones.length})</span>
                        </div>
                    ) : (
                        <button
                            type="button"
                            onClick={() => setShowCompleted((value) => !value)}
                            className="inline-flex items-center gap-2 text-sm font-medium text-foreground-muted transition-colors hover:text-foreground"
                        >
                            <span>Completed milestones</span>
                            <span className="text-xs text-foreground-subtle">({completedMilestones.length})</span>
                            <svg
                                className={`w-4 h-4 transition-transform ${showCompleted ? "rotate-180" : ""}`}
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                            >
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                            </svg>
                        </button>
                    )}
                    {(isSearchActive || showCompleted) && (
                        <div className="mt-4 space-y-4">
                            {completedMilestones.map((bucket) => renderMilestoneCard(bucket, false))}
                        </div>
                    )}
                </div>
            )}

            {/* Empty state */}
            {noMilestones && !unassignedBucket?.total && (
                <div className="flex flex-col items-center justify-center py-16 text-center">
                    <svg className="mb-4 h-12 w-12 text-foreground-subtle" fill="none" stroke="currentColor"
                         viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                              d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                    </svg>
                    <p className="text-foreground-subtle">No milestones yet. Create one to start organizing your
                        tasks.</p>
                </div>
            )}

            {/* Add modal */}
            <Modal isOpen={showAddModal} onClose={closeAddModal} title="Add milestone" maxWidthClass="max-w-md">
                <form onSubmit={handleAddMilestone} className="space-y-4">
                    <div className="space-y-2">
                        <label className="text-sm font-medium text-foreground">Milestone name</label>
                        <input
                            type="text"
                            value={newMilestone}
                            onChange={(e) => handleNewMilestoneChange(e.target.value)}
                            placeholder="e.g. Release 1.0"
                            autoFocus
                            className="w-full rounded-md border border-border-strong bg-surface px-3 py-2 text-sm text-foreground focus:border-transparent focus:outline-none focus:ring-2 focus:ring-focus"
                        />
                        {error && <p className="text-xs text-danger">{error}</p>}
                    </div>
                    <div className="flex justify-end gap-2">
                        <button
                            type="button"
                            onClick={closeAddModal}
                            className="px-4 py-2 border border-border-strong rounded-md text-sm font-medium text-foreground-muted bg-surface transition-colors hover:bg-surface-muted"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={isSaving || !newMilestone.trim()}
                            className="px-4 py-2 rounded-md text-sm font-medium text-foreground-inverse bg-brand hover:bg-brand-emphasis disabled:opacity-60 transition-colors"
                        >
                            {isSaving ? "Saving..." : "Create"}
                        </button>
                    </div>
                </form>
            </Modal>
        </div>
    );
};

export default MilestonesPage;
