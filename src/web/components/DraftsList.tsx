import React, {useEffect, useState} from 'react';
import {type Task} from '../../types';

interface DraftsListProps {
    onEditTask: (task: Task) => void;
    onNewDraft: () => void;
}

const DraftsList: React.FC<DraftsListProps> = ({onEditTask, onNewDraft}) => {
    const [drafts, setDrafts] = useState<Task[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        loadDrafts();

        // Listen for draft updates
        const handleDraftsUpdated = () => {
            loadDrafts();
        };

        window.addEventListener('drafts-updated', handleDraftsUpdated);
        return () => {
            window.removeEventListener('drafts-updated', handleDraftsUpdated);
        };
    }, []);

    const loadDrafts = async () => {
        try {
            setLoading(true);
            const response = await fetch('/api/drafts');
            if (!response.ok) {
                throw new Error(`Failed to load drafts: ${response.statusText}`);
            }
            const draftsData = await response.json();
            // Sort drafts by ID descending (newest first) - same as TaskList
            const sortedDrafts = [...draftsData].sort((a, b) => {
                // Extract numeric part from task IDs (task-1, task-2, etc.)
                const idA = parseInt(a.id.replace('task-', ''), 10);
                const idB = parseInt(b.id.replace('task-', ''), 10);
                return idB - idA; // Highest ID first (newest)
            });
            setDrafts(sortedDrafts);
            setError(null);
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Failed to load drafts');
        } finally {
            setLoading(false);
        }
    };

    const handlePromoteDraft = async (draftId: string) => {
        try {
            const response = await fetch(`/api/drafts/${draftId}/promote`, {
                method: 'POST',
            });

            if (!response.ok) {
                throw new Error(`Failed to promote draft: ${response.statusText}`);
            }

            // Reload drafts after successful promotion
            await loadDrafts();
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Failed to promote draft');
        }
    };

    const getPriorityColor = (priority?: string) => {
        switch (priority?.toLowerCase()) {
            case 'high':
                return 'bg-priority-high-soft text-priority-high';
            case 'medium':
                return 'bg-priority-medium-soft text-priority-medium';
            case 'low':
                return 'bg-priority-low-soft text-priority-low';
            default:
                return 'bg-surface-muted text-foreground-muted';
        }
    };

    if (loading) {
        return (
            <div className="flex-1 flex items-center justify-center">
                <div className="text-foreground-subtle">Loading drafts...</div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="flex-1 flex items-center justify-center">
                <div className="text-danger">Error: {error}</div>
                <button
                    onClick={loadDrafts}
                    className="ml-4 inline-flex items-center rounded-md bg-brand px-4 py-2 text-sm font-medium text-foreground-inverse transition-colors hover:bg-brand-emphasis focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-focus"
                >
                    Retry
                </button>
            </div>
        );
    }

    return (
        <div className="w-full px-4 py-8 transition-colors duration-200">
            <div className="flex items-center justify-between mb-6">
                <h1 className="text-2xl font-bold text-foreground">Draft Tasks</h1>
                <div className="flex items-center space-x-4">
                    <div className="text-sm text-foreground-muted">
                        {drafts.length} draft{drafts.length !== 1 ? 's' : ''}
                    </div>
                    <button
                        className="inline-flex items-center rounded-md bg-brand px-4 py-2 text-sm font-medium text-foreground-inverse transition-colors duration-200 hover:bg-brand-emphasis focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-focus focus:ring-offset-canvas"
                        onClick={onNewDraft}
                    >
                        + New Draft
                    </button>
                </div>
            </div>

            {drafts.length === 0 ? (
                <div className="text-center py-12">
                    <svg className="mx-auto h-12 w-12 text-foreground-subtle" fill="none"
                         stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                              d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                    </svg>
                    <h3 className="mt-2 text-sm font-medium text-foreground">No drafts</h3>
                    <p className="mt-1 text-sm text-foreground-subtle">Draft tasks will appear here before
                        they're promoted to the main backlog.</p>
                </div>
            ) : (
                <div className="space-y-4">
                    {drafts.map((draft) => (
                        <div
                            key={draft.id}
                            className="bg-surface border border-border rounded-lg p-4 hover:bg-surface-muted transition-colors duration-200"
                        >
                            <div className="flex items-start justify-between">
                                <div className="flex-1 cursor-pointer" onClick={() => onEditTask(draft)}>
                                    <div className="flex items-center space-x-3 mb-2">
                                        <h3 className="text-lg font-medium text-foreground">{draft.title}</h3>
                                        {draft.priority && (
                                            <span
                                                className={`px-2 py-1 inb text-xs font-medium rounded-circle ${getPriorityColor(draft.priority)}`}>
                          {draft.priority}
                        </span>
                                        )}
                                    </div>
                                    <div
                                        className="flex items-center space-x-4 text-sm text-foreground-subtle mb-2">
                                        <span>{draft.id}</span>
                                        <span>Created: {new Date(draft.createdDate).toLocaleDateString()}</span>
                                        {draft.updatedDate && (
                                            <span>Updated: {new Date(draft.updatedDate).toLocaleDateString()}</span>
                                        )}
                                    </div>
                                    {draft.assignee && draft.assignee.length > 0 && (
                                        <div className="flex items-center space-x-2 mb-2">
                                            <span
                                                className="text-sm text-foreground-subtle">Assigned to:</span>
                                            <div className="flex flex-wrap gap-1">
                                                {draft.assignee.map((person) => (
                                                    <span key={person}
                                                          className="px-2 py-1 text-xs bg-brand-soft text-brand rounded-circle">
                              {person}
                            </span>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                    {draft.labels && draft.labels.length > 0 && (
                                        <div className="flex flex-wrap gap-1">
                                            {draft.labels.map((label) => (
                                                <span key={label}
                                                      className="px-2 py-1 text-xs bg-surface-muted text-foreground-muted rounded-circle">
                            {label}
                          </span>
                                            ))}
                                        </div>
                                    )}
                                </div>
                                <div className="ml-4">
                                    <button
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            handlePromoteDraft(draft.id);
                                        }}
                                        className="inline-flex items-center rounded-md bg-success px-3 py-1.5 text-sm font-medium text-foreground-inverse transition-colors duration-200 hover:bg-success-emphasis focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-success focus:ring-offset-canvas"
                                    >
                                        Promote to Task
                                    </button>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

export default DraftsList;
