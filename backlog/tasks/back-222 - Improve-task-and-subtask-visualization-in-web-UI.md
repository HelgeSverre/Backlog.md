---
id: BACK-222
title: Improve task and subtask visualization in web UI
status: To Do
assignee: []
created_date: '2025-08-03'
updated_date: '2026-05-23 03:06'
labels: []
dependencies: []
ordinal: 27000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
The current web UI doesn't effectively visualize the parent-child relationship between tasks and subtasks. While the data model supports hierarchical tasks through parentTaskId and subtasks fields, the UI presents all tasks at the same level without clear visual hierarchy.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Parent tasks visually indicate they have subtasks (badge or icon)
- [ ] #2 Subtasks are displayed with visual hierarchy (indentation or nesting)
- [ ] #3 Users can expand/collapse subtask groups in the board view
- [ ] #4 Parent task cards show subtask completion progress (e.g. "3/5 complete")
- [ ] #5 Subtasks can be created directly from parent task cards
- [ ] #6 Task hierarchy is preserved when dragging tasks between columns
- [ ] #7 Board view has toggle option to show/hide subtasks
- [ ] #8 Parent-child relationships are clear and intuitive to users
- [ ] #9 Agent instructions improved to reflect usage of subtasks
<!-- AC:END -->
