import { Command } from "commander";
import { createGraphClient } from "../graph-client.js";
import { PlannerService } from "../planner-service.js";
import { printOutput, printError, printSuccess, type OutputFormat } from "../utils/output.js";
import { requirePlanId } from "../utils/config.js";

const PRIORITY_MAP: Record<string, number> = {
  urgent: 1,
  important: 3,
  medium: 5,
  low: 9,
};

const PROGRESS_MAP: Record<string, number> = {
  "not started": 0,
  "in progress": 50,
  completed: 100,
  done: 100,
};

function getService(): PlannerService {
  return new PlannerService(createGraphClient());
}

export function createTasksCommand(): Command {
  const tasks = new Command("tasks").description("Manage Planner tasks");

  // ── list ──────────────────────────────────────────────────────────

  tasks
    .command("list")
    .description("List all tasks in a Planner plan")
    .option("--plan-id <id>", "Plan ID (or set PLAN_ID env var)")
    .option("--format <format>", "Output format: json | table", "json")
    .action(async (opts) => {
      try {
        const planId = requirePlanId(opts.planId);
        const service = getService();
        const tasks = await service.listTasks(planId);

        const simplified = tasks.map(
          (t: {
            id: string;
            title: string;
            percentComplete: number;
            priority: number;
            bucketId: string;
            dueDateTime: string | null;
            createdDateTime: string;
            assignments: Record<string, unknown>;
          }) => ({
            id: t.id,
            title: t.title,
            progress: t.percentComplete === 100 ? "completed" : t.percentComplete === 50 ? "in progress" : "not started",
            percentComplete: t.percentComplete,
            priority: priorityLabel(t.priority),
            bucketId: t.bucketId,
            dueDate: t.dueDateTime,
            assigneeCount: Object.keys(t.assignments ?? {}).length,
          })
        );

        printOutput(simplified, opts.format as OutputFormat);
      } catch (e) {
        printError(e instanceof Error ? e.message : String(e));
        process.exit(1);
      }
    });

  // ── search ────────────────────────────────────────────────────────

  tasks
    .command("search <query>")
    .description("Search tasks by title within a plan")
    .option("--plan-id <id>", "Plan ID (or set PLAN_ID env var)")
    .option("--format <format>", "Output format: json | table", "json")
    .action(async (query: string, opts) => {
      try {
        const planId = requirePlanId(opts.planId);
        const service = getService();
        const results = await service.searchTasks(planId, query);

        const simplified = results.map(
          (t: {
            id: string;
            title: string;
            percentComplete: number;
            priority: number;
            bucketId: string;
            dueDateTime: string | null;
          }) => ({
            id: t.id,
            title: t.title,
            progress: t.percentComplete === 100 ? "completed" : t.percentComplete === 50 ? "in progress" : "not started",
            percentComplete: t.percentComplete,
            priority: priorityLabel(t.priority),
            bucketId: t.bucketId,
            dueDate: t.dueDateTime,
          })
        );

        printOutput(simplified, opts.format as OutputFormat);
      } catch (e) {
        printError(e instanceof Error ? e.message : String(e));
        process.exit(1);
      }
    });

  // ── get ───────────────────────────────────────────────────────────

  tasks
    .command("get <taskId>")
    .description("Get details of a specific task")
    .option("--format <format>", "Output format: json | table", "json")
    .action(async (taskId: string, opts) => {
      try {
        const service = getService();
        const [task, details] = await Promise.all([
          service.getTask(taskId),
          service.getTaskDetails(taskId),
        ]);
        printOutput({ ...task, details }, opts.format as OutputFormat);
      } catch (e) {
        printError(e instanceof Error ? e.message : String(e));
        process.exit(1);
      }
    });

  // ── create ────────────────────────────────────────────────────────

  tasks
    .command("create")
    .description("Create a new Planner task")
    .requiredOption("--title <title>", "Task title")
    .option("--plan-id <id>", "Plan ID (or set PLAN_ID env var)")
    .option("--bucket-id <id>", "Bucket ID to place the task in")
    .option("--priority <priority>", "Priority: urgent, important, medium, low")
    .option("--due <date>", "Due date (ISO 8601, e.g. 2025-04-01)")
    .option("--start <date>", "Start date (ISO 8601)")
    .option("--assign <userIds...>", "User IDs to assign")
    .option("--progress <progress>", "Progress: 'not started', 'in progress', 'completed'")
    .option("--format <format>", "Output format: json | table", "json")
    .action(async (opts) => {
      try {
        const planId = requirePlanId(opts.planId);
        const service = getService();

        const assignments: Record<string, { "@odata.type": string; orderHint: string }> = {};
        if (opts.assign) {
          for (const userId of opts.assign) {
            assignments[userId] = {
              "@odata.type": "#microsoft.graph.plannerAssignment",
              orderHint: " !",
            };
          }
        }

        const task = await service.createTask({
          planId,
          title: opts.title,
          bucketId: opts.bucketId,
          startDateTime: opts.start ? new Date(opts.start).toISOString() : undefined,
          dueDateTime: opts.due ? new Date(opts.due).toISOString() : undefined,
          priority: opts.priority ? (PRIORITY_MAP[opts.priority.toLowerCase()] ?? 5) : undefined,
          percentComplete: opts.progress ? (PROGRESS_MAP[opts.progress.toLowerCase()] ?? 0) : undefined,
          assignments: Object.keys(assignments).length > 0 ? assignments : undefined,
        });

        printSuccess(`Task created: "${opts.title}"`, task);
      } catch (e) {
        printError(e instanceof Error ? e.message : String(e));
        process.exit(1);
      }
    });

  // ── update ────────────────────────────────────────────────────────

  tasks
    .command("update <taskId>")
    .description("Update an existing Planner task")
    .option("--title <title>", "New title")
    .option("--bucket-id <id>", "Move to a different bucket")
    .option("--priority <priority>", "Priority: urgent, important, medium, low")
    .option("--due <date>", "Due date (ISO 8601) or 'clear'")
    .option("--start <date>", "Start date (ISO 8601) or 'clear'")
    .option("--progress <progress>", "Progress: 'not started', 'in progress', 'completed'")
    .option("--percent-complete <pct>", "Percent complete (0-100)", parseInt)
    .option("--assign <userIds...>", "User IDs to assign (replaces current)")
    .option("--description <text>", "Task description / notes")
    .option("--format <format>", "Output format: json | table", "json")
    .action(async (taskId: string, opts) => {
      try {
        const service = getService();

        const updates: Record<string, unknown> = {};

        if (opts.title) updates.title = opts.title;
        if (opts.bucketId) updates.bucketId = opts.bucketId;

        if (opts.priority) {
          updates.priority = PRIORITY_MAP[opts.priority.toLowerCase()] ?? 5;
        }

        if (opts.progress) {
          updates.percentComplete = PROGRESS_MAP[opts.progress.toLowerCase()] ?? 0;
        } else if (opts.percentComplete !== undefined) {
          updates.percentComplete = opts.percentComplete;
        }

        if (opts.due) {
          updates.dueDateTime = opts.due === "clear" ? null : new Date(opts.due).toISOString();
        }
        if (opts.start) {
          updates.startDateTime = opts.start === "clear" ? null : new Date(opts.start).toISOString();
        }

        if (opts.assign) {
          const assignments: Record<string, { "@odata.type": string; orderHint: string }> = {};
          for (const userId of opts.assign) {
            assignments[userId] = {
              "@odata.type": "#microsoft.graph.plannerAssignment",
              orderHint: " !",
            };
          }
          updates.assignments = assignments;
        }

        // Update task properties
        if (Object.keys(updates).length > 0) {
          const task = await service.getTask(taskId);
          const etag = task["@odata.etag"];
          await service.updateTask(taskId, etag, updates);
        }

        // Update description separately (different API endpoint)
        if (opts.description) {
          const details = await service.getTaskDetails(taskId);
          const etag = details["@odata.etag"];
          await service.updateTaskDetails(taskId, etag, {
            description: opts.description,
            previewType: "description",
          });
        }

        const updated = await service.getTask(taskId);
        printSuccess(`Task updated: ${taskId}`, updated);
      } catch (e) {
        printError(e instanceof Error ? e.message : String(e));
        process.exit(1);
      }
    });

  // ── complete ──────────────────────────────────────────────────────

  tasks
    .command("complete <taskId>")
    .description("Mark a task as complete (100%)")
    .action(async (taskId: string) => {
      try {
        const service = getService();
        await service.completeTask(taskId);
        const task = await service.getTask(taskId);
        printSuccess(`Task completed: ${task.title}`, task);
      } catch (e) {
        printError(e instanceof Error ? e.message : String(e));
        process.exit(1);
      }
    });

  // ── delete ────────────────────────────────────────────────────────

  tasks
    .command("delete <taskId>")
    .description("Delete a task permanently")
    .action(async (taskId: string) => {
      try {
        const service = getService();
        await service.deleteTask(taskId);
        printSuccess(`Task deleted: ${taskId}`);
      } catch (e) {
        printError(e instanceof Error ? e.message : String(e));
        process.exit(1);
      }
    });

  return tasks;
}

function priorityLabel(p: number): string {
  if (p <= 1) return "urgent";
  if (p <= 3) return "important";
  if (p <= 5) return "medium";
  return "low";
}
