# Example Conversations

Real-world examples of how the Planner skill handles natural language commands.

---

## 1. Update Task Status

**User:** "update task Add OKR view in progress"

**Agent workflow:**
```bash
# Step 1: Search for the task
cd X:\msworkspace\PlannerAgentSkills\cli
npx tsx src/index.ts tasks search "Add OKR view"
```
```json
[
  { "id": "abc123", "title": "Add OKR view", "progress": "not started", "priority": "medium" }
]
```
```bash
# Step 2: Update the task
npx tsx src/index.ts tasks update abc123 --progress "in progress"
```

**Agent response:** "Updated task 'Add OKR view' to **in progress** (50%)."

---

## 2. Create a Task with Details

**User:** "create an urgent task: Fix authentication timeout, due March 20, assign to John"

**Agent workflow:**
```bash
# Step 1: Find John's user ID
npx tsx src/index.ts users list --search "John"
```
```json
[
  { "id": "user456", "name": "John Smith", "email": "john@contoso.com" }
]
```
```bash
# Step 2: Create the task
npx tsx src/index.ts tasks create --title "Fix authentication timeout" --priority urgent --due 2025-03-20 --assign user456
```

**Agent response:** "Created urgent task 'Fix authentication timeout' due March 20, assigned to John Smith."

---

## 3. List Tasks by Status

**User:** "what tasks are in progress?"

**Agent workflow:**
```bash
npx tsx src/index.ts tasks list
```
```json
[
  { "id": "abc123", "title": "Add OKR view", "progress": "in progress", "priority": "medium" },
  { "id": "def456", "title": "API refactoring", "progress": "in progress", "priority": "important" },
  { "id": "ghi789", "title": "Fix login bug", "progress": "completed", "priority": "urgent" }
]
```

**Agent response:** "There are **2 tasks in progress**:
1. **Add OKR view** (medium priority)
2. **API refactoring** (important priority)"

---

## 4. Complete a Task

**User:** "mark Fix login bug as done"

**Agent workflow:**
```bash
npx tsx src/index.ts tasks search "Fix login bug"
# → Returns task ID: ghi789

npx tsx src/index.ts tasks complete ghi789
```

**Agent response:** "Marked 'Fix login bug' as **completed** ✓"

---

## 5. Search and Get Task Details

**User:** "show me details for the OKR task"

**Agent workflow:**
```bash
npx tsx src/index.ts tasks search "OKR"
# → Returns task ID: abc123

npx tsx src/index.ts tasks get abc123
```

**Agent response:** "**Add OKR view**
- Status: In Progress (50%)
- Priority: Medium
- Due: March 25, 2025
- Bucket: Sprint 42
- Description: Implement the OKR tracking view with quarterly rollups..."

---

## 6. Assign a Task

**User:** "assign the API refactoring task to Maria"

**Agent workflow:**
```bash
npx tsx src/index.ts users list --search "Maria"
# → Returns user ID: user789

npx tsx src/index.ts tasks search "API refactoring"
# → Returns task ID: def456

npx tsx src/index.ts tasks update def456 --assign user789
```

**Agent response:** "Assigned 'API refactoring' to Maria Garcia."

---

## 7. Set Priority

**User:** "make the database migration task urgent"

**Agent workflow:**
```bash
npx tsx src/index.ts tasks search "database migration"
# → Returns task ID: jkl012

npx tsx src/index.ts tasks update jkl012 --priority urgent
```

**Agent response:** "Set priority of 'Database migration' to **urgent**."

---

## 8. Discover Plans and Buckets

**User:** "what plans do we have?"

**Agent workflow:**
```bash
# First discover the group
npx tsx src/index.ts groups list
# → Shows available groups

npx tsx src/index.ts plans list --group-id <selectedGroupId>
```

**Agent response:** "Found 3 plans in the Engineering Team group:
1. **Sprint 42** (12 tasks)
2. **Q1 Roadmap** (8 tasks)
3. **Tech Debt** (5 tasks)"

---

## 9. Ambiguous Task Name

**User:** "update the API task"

**Agent workflow:**
```bash
npx tsx src/index.ts tasks search "API"
```
```json
[
  { "id": "def456", "title": "API refactoring", "progress": "in progress" },
  { "id": "mno345", "title": "API documentation", "progress": "not started" }
]
```

**Agent response:** "I found 2 tasks matching 'API':
1. **API refactoring** (in progress)
2. **API documentation** (not started)

Which one did you mean?"

---

## 10. Delete a Task

**User:** "delete the test task"

**Agent workflow:**
```bash
npx tsx src/index.ts tasks search "test"
# → Returns task ID: pqr678, title: "Test deployment pipeline"
```

**Agent response:** "I found 'Test deployment pipeline'. Are you sure you want to **permanently delete** this task?"

**User:** "yes"

```bash
npx tsx src/index.ts tasks delete pqr678
```

**Agent response:** "Deleted task 'Test deployment pipeline'."
