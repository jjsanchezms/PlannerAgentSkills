---
name: planner
description: >
  Manage Microsoft Planner tasks conversationally. Use this skill when the user
  wants to create, update, list, search, assign, complete, or delete tasks in
  Microsoft Planner. Handles natural language like "update task Add OKR view in
  progress", "create a task for API refactoring", or "what tasks are in progress?".
---

# Microsoft Planner Skill

## When to Use This Skill

Activate when the user:
- Mentions "task", "planner", "plan", "bucket", or "board" in a project management context
- Wants to update task status (e.g., "mark X in progress", "complete task Y")
- Wants to create new tasks (e.g., "add a task for Z")
- Wants to list or search tasks (e.g., "what's in progress?", "show my tasks")
- Wants to assign tasks to people
- Wants to view plans, buckets, or categories
- Uses phrases like "update task", "move task", "set priority", "set due date"

## Prerequisites

The CLI tool must be installed and configured:
- Location: `X:\msworkspace\PlannerAgentSkills\cli`
- Run commands with: `npx tsx src/index.ts` (from the cli directory)
- Or if built: `node dist/index.js`
- Environment: `.env` file with `CLIENT_ID`, `TENANT_ID`, `CLIENT_SECRET`, and optionally `PLAN_ID`

## CLI Command Reference

All commands are run from the `X:\msworkspace\PlannerAgentSkills\cli` directory.
Base command: `npx tsx src/index.ts`

### Task Commands

| Command | Description |
|---------|-------------|
| `tasks list [--plan-id ID]` | List all tasks in a plan |
| `tasks search "query" [--plan-id ID]` | Search tasks by title |
| `tasks get <taskId>` | Get full task details |
| `tasks create --title "Title" [options]` | Create a new task |
| `tasks update <taskId> [options]` | Update a task |
| `tasks complete <taskId>` | Mark task as complete (100%) |
| `tasks delete <taskId>` | Delete a task permanently |

### Task Create/Update Options

| Option | Description | Example |
|--------|-------------|---------|
| `--title <text>` | Task title | `--title "Fix login bug"` |
| `--plan-id <id>` | Plan ID | `--plan-id abc123` |
| `--bucket-id <id>` | Bucket to place task in | `--bucket-id xyz789` |
| `--priority <level>` | urgent, important, medium, low | `--priority urgent` |
| `--progress <status>` | "not started", "in progress", "completed" | `--progress "in progress"` |
| `--percent-complete <n>` | 0-100 (update only) | `--percent-complete 50` |
| `--due <date>` | Due date (ISO 8601) or "clear" | `--due 2025-04-01` |
| `--start <date>` | Start date (ISO 8601) or "clear" | `--start 2025-03-15` |
| `--assign <ids...>` | User IDs to assign | `--assign user1 user2` |
| `--description <text>` | Description/notes (update only) | `--description "Review needed"` |

### Plan & Organization Commands

| Command | Description |
|---------|-------------|
| `groups list [--search query]` | List Microsoft 365 groups |
| `plans list [--group-id ID]` | List plans in a group |
| `plans get <planId>` | Get plan details |
| `buckets list [--plan-id ID]` | List buckets in a plan |
| `categories list [--plan-id ID]` | List category labels in a plan |
| `users list [--search query]` | Search users for assignment |

## Natural Language → CLI Mapping

When the user speaks naturally, map their intent to CLI commands:

### Status Updates
| User Says | CLI Command |
|-----------|-------------|
| "update task X in progress" | First: `tasks search "X"` → get taskId → `tasks update <id> --progress "in progress"` |
| "mark task X as done" | First: `tasks search "X"` → get taskId → `tasks complete <id>` |
| "set task X to not started" | First: `tasks search "X"` → get taskId → `tasks update <id> --progress "not started"` |

### Creating Tasks
| User Says | CLI Command |
|-----------|-------------|
| "create a task for API refactoring" | `tasks create --title "API refactoring"` |
| "add an urgent task: Fix login bug, due April 1" | `tasks create --title "Fix login bug" --priority urgent --due 2025-04-01` |

### Querying Tasks
| User Says | CLI Command |
|-----------|-------------|
| "what tasks are in progress?" | `tasks list` → filter by progress = "in progress" |
| "find the OKR task" | `tasks search "OKR"` |
| "show me all tasks" | `tasks list` |

### Assignments
| User Says | CLI Command |
|-----------|-------------|
| "assign task X to John" | First: `users list --search "John"` → get userId → `tasks search "X"` → get taskId → `tasks update <id> --assign <userId>` |

### Priority & Dates
| User Says | CLI Command |
|-----------|-------------|
| "make task X urgent" | `tasks search "X"` → `tasks update <id> --priority urgent` |
| "set due date for X to next Friday" | Calculate date → `tasks update <id> --due 2025-03-21` |

## Step-by-Step Workflow

When the user gives a natural language command:

1. **Parse the intent**: Identify the action (create, update, list, search, complete, delete, assign)
2. **Identify the task**: If a task name is mentioned, use `tasks search "name"` to find it
3. **Identify parameters**: Extract priority, dates, progress, assignees from the command
4. **Execute the CLI command**: Run the appropriate command from the cli directory
5. **Report the result**: Summarize what was done in natural language

### Important Rules

- **Always search first**: When the user refers to a task by name, use `tasks search` to find the task ID before updating
- **Confirm ambiguity**: If search returns multiple tasks, ask the user which one they mean
- **Handle missing plan ID**: If PLAN_ID isn't set in .env, ask the user or use `groups list` → `plans list` to discover it
- **Date formatting**: Convert natural dates ("next Friday", "end of month") to ISO 8601
- **Progress mapping**: "in progress" = 50%, "not started" = 0%, "completed"/"done" = 100%
- **Priority mapping**: urgent = 1, important = 3, medium = 5, low = 9

## File References

- **CLI source**: `X:\msworkspace\PlannerAgentSkills\cli\src\`
- **Patterns**: See `patterns/` for detailed command mapping and Planner concepts
- **Examples**: See `examples/` for full conversation flows
