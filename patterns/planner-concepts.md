# Microsoft Planner Concepts

Reference for the Planner domain model used by this skill.

## Hierarchy

```
Organization (Tenant)
└── Groups (Microsoft 365 Groups / Teams)
    └── Plans (Planner Plans)
        ├── Buckets (columns / swim lanes)
        │   └── Tasks
        └── Categories (color-coded labels)
```

## Key Entities

### Group
A Microsoft 365 Group (often a Team). Plans belong to groups.

| Field | Description |
|-------|-------------|
| id | Unique identifier |
| displayName | Group name (e.g., "Engineering Team") |
| description | Group description |
| mail | Group email address |

### Plan
A Planner plan containing buckets and tasks.

| Field | Description |
|-------|-------------|
| id | Unique identifier |
| title | Plan name (e.g., "Sprint 42") |
| owner | Group ID that owns this plan |
| createdDateTime | When the plan was created |

### Bucket
A column/category within a plan (like a Kanban column).

| Field | Description |
|-------|-------------|
| id | Unique identifier |
| name | Bucket name (e.g., "To Do", "In Progress", "Done") |
| planId | Parent plan ID |
| orderHint | Sort order |

### Task
A work item within a plan.

| Field | Type | Description |
|-------|------|-------------|
| id | string | Unique identifier |
| title | string | Task title |
| planId | string | Parent plan ID |
| bucketId | string | Bucket this task belongs to |
| percentComplete | number | 0 = Not Started, 50 = In Progress, 100 = Completed |
| priority | number | 1 = Urgent, 3 = Important, 5 = Medium, 9 = Low |
| startDateTime | string? | ISO 8601 start date |
| dueDateTime | string? | ISO 8601 due date |
| assignments | object | Map of userId → assignment object |
| appliedCategories | object | Map of categoryN → true/false |
| createdDateTime | string | When the task was created |
| @odata.etag | string | Version tag (required for updates) |

### Task Details
Extended information for a task (separate API call).

| Field | Type | Description |
|-------|------|-------------|
| description | string | Rich text description / notes |
| previewType | string | "description", "reference", "checklist" |
| checklist | object | Checklist items (key-value pairs) |
| references | object | Attached links / files |
| @odata.etag | string | Version tag (required for updates) |

### Category
Color-coded labels defined per plan (up to 25).

| Key | Default Color |
|-----|--------------|
| category1 | Pink |
| category2 | Red |
| category3 | Yellow |
| category4 | Green |
| category5 | Blue |
| category6 | Purple |
| category7–25 | Additional colors |

## Progress States

| percentComplete | Label | Description |
|----------------|-------|-------------|
| 0 | Not Started | Task hasn't been started |
| 50 | In Progress | Task is actively being worked on |
| 100 | Completed | Task is done |

**Note**: Planner only supports 0, 50, and 100 as `percentComplete` values via the API.
Other values (25, 75) can be set but aren't standard.

## Priority Levels

| Value | Label | Description |
|-------|-------|-------------|
| 1 | Urgent | Needs immediate attention |
| 3 | Important | High priority |
| 5 | Medium | Normal priority (default) |
| 9 | Low | Low priority |

## ETag Concurrency

Planner uses optimistic concurrency with ETags:
- Every task and task-details object has an `@odata.etag` field
- To update or delete, you must include `If-Match: <etag>` header
- If the resource was modified since you read it, the update fails with 409 Conflict
- The CLI handles this automatically by fetching the latest ETag before each update

## API Endpoints (Graph v1.0)

| Operation | Method | Endpoint |
|-----------|--------|----------|
| List groups | GET | `/groups` |
| List plans | GET | `/groups/{groupId}/planner/plans` |
| Get plan | GET | `/planner/plans/{planId}` |
| Plan details | GET | `/planner/plans/{planId}/details` |
| List buckets | GET | `/planner/plans/{planId}/buckets` |
| List tasks | GET | `/planner/plans/{planId}/tasks` |
| Get task | GET | `/planner/tasks/{taskId}` |
| Task details | GET | `/planner/tasks/{taskId}/details` |
| Create task | POST | `/planner/tasks` |
| Update task | PATCH | `/planner/tasks/{taskId}` |
| Update details | PATCH | `/planner/tasks/{taskId}/details` |
| Delete task | DELETE | `/planner/tasks/{taskId}` |
| List users | GET | `/users` |
