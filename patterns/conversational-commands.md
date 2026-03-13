# Conversational Command Patterns

This document maps natural language patterns to CLI commands for the Planner skill.

## Intent Classification

### Status Update Patterns
Triggers: "update", "set", "mark", "change", "move"

| Pattern | Intent | Parameters |
|---------|--------|------------|
| `update task {name} {status}` | update_status | name, status |
| `mark {name} as {status}` | update_status | name, status |
| `set {name} to {status}` | update_status | name, status |
| `move {name} to {bucket}` | update_bucket | name, bucket |
| `{name} is now {status}` | update_status | name, status |
| `change {name} status to {status}` | update_status | name, status |

Status synonyms:
- **not started**: "not started", "todo", "to do", "pending", "backlog", "reset"
- **in progress**: "in progress", "started", "working on", "active", "wip", "doing"
- **completed**: "completed", "done", "finished", "complete", "resolved", "closed"

### Task Creation Patterns
Triggers: "create", "add", "new", "make"

| Pattern | Intent | Parameters |
|---------|--------|------------|
| `create a task for {title}` | create_task | title |
| `add task: {title}` | create_task | title |
| `new task {title} with priority {priority}` | create_task | title, priority |
| `create {title}, due {date}` | create_task | title, due_date |
| `add {title} and assign to {person}` | create_task | title, assignee |

### Query Patterns
Triggers: "list", "show", "what", "find", "search", "which", "how many"

| Pattern | Intent | Parameters |
|---------|--------|------------|
| `what tasks are {status}?` | query_by_status | status |
| `show me all tasks` | list_all | — |
| `find {query}` | search | query |
| `list tasks in {bucket}` | query_by_bucket | bucket |
| `what's assigned to {person}?` | query_by_assignee | person |
| `how many tasks are done?` | count_by_status | status |

### Assignment Patterns
Triggers: "assign", "give", "delegate"

| Pattern | Intent | Parameters |
|---------|--------|------------|
| `assign {task} to {person}` | assign | task, person |
| `give {task} to {person}` | assign | task, person |
| `{person} should work on {task}` | assign | task, person |

### Priority Patterns
Triggers: "priority", "urgent", "important"

| Pattern | Intent | Parameters |
|---------|--------|------------|
| `make {task} urgent` | set_priority | task, urgent |
| `set priority of {task} to {level}` | set_priority | task, level |
| `{task} is important` | set_priority | task, important |

### Date Patterns
Triggers: "due", "deadline", "by", "start"

| Pattern | Intent | Parameters |
|---------|--------|------------|
| `set due date for {task} to {date}` | set_due_date | task, date |
| `{task} is due {date}` | set_due_date | task, date |
| `deadline for {task}: {date}` | set_due_date | task, date |
| `start {task} on {date}` | set_start_date | task, date |

## Multi-Step Command Resolution

Some commands require multiple CLI calls. Here's the resolution order:

### "Update task X in progress"
```
1. tasks search "X" --plan-id $PLAN_ID
   → Returns matching tasks with IDs
2. If exactly 1 match:
   tasks update <taskId> --progress "in progress"
3. If multiple matches:
   Ask user to clarify which task
4. If no matches:
   Report "No task found matching 'X'"
```

### "Assign task X to John"
```
1. users list --search "John"
   → Returns user IDs
2. tasks search "X" --plan-id $PLAN_ID
   → Returns task IDs
3. tasks update <taskId> --assign <userId>
```

### "Create urgent task 'Fix bug' and assign to John, due Friday"
```
1. users list --search "John"
   → Returns userId
2. Calculate Friday's date → ISO 8601
3. tasks create --title "Fix bug" --priority urgent --due 2025-03-21 --assign <userId>
```
