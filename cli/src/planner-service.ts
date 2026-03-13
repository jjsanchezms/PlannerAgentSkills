import { Client } from "@microsoft/microsoft-graph-client";

// ─── Types ──────────────────────────────────────────────────────────────────

export interface PlannerTaskInput {
  planId: string;
  bucketId?: string;
  title: string;
  assignments?: Record<string, { "@odata.type": string; orderHint: string }>;
  startDateTime?: string;
  dueDateTime?: string;
  percentComplete?: number;
  priority?: number;
  appliedCategories?: Record<string, boolean>;
}

export interface PlannerTaskUpdate {
  title?: string;
  bucketId?: string;
  startDateTime?: string | null;
  dueDateTime?: string | null;
  percentComplete?: number;
  priority?: number;
  assignments?: Record<
    string,
    { "@odata.type": string; orderHint: string } | null
  >;
  appliedCategories?: Record<string, boolean>;
}

export interface PlannerTaskDetails {
  description?: string;
  previewType?: string;
}

// ─── Service ────────────────────────────────────────────────────────────────

export class PlannerService {
  constructor(private client: Client) {}

  // ── Users ──────────────────────────────────────────────────────────

  async listUsers(search?: string) {
    let req = this.client
      .api("/users")
      .select("id,displayName,mail,userPrincipalName,jobTitle,department")
      .top(100);

    if (search) {
      req = req
        .header("ConsistencyLevel", "eventual")
        .search(`"displayName:${search}"`);
    }

    const res = await req.get();
    return res.value;
  }

  // ── Groups ─────────────────────────────────────────────────────────

  async listGroups(search?: string) {
    let req = this.client
      .api("/groups")
      .select("id,displayName,description,mail,groupTypes")
      .top(100);

    if (search) {
      req = req
        .header("ConsistencyLevel", "eventual")
        .search(`"displayName:${search}"`);
    }

    const res = await req.get();
    return res.value;
  }

  // ── Plans ──────────────────────────────────────────────────────────

  async listPlans(groupId: string) {
    const res = await this.client.api(`/groups/${groupId}/planner/plans`).get();
    return res.value;
  }

  async getPlan(planId: string) {
    return this.client.api(`/planner/plans/${planId}`).get();
  }

  async getPlanDetails(planId: string) {
    return this.client.api(`/planner/plans/${planId}/details`).get();
  }

  // ── Buckets ────────────────────────────────────────────────────────

  async listBuckets(planId: string) {
    const res = await this.client.api(`/planner/plans/${planId}/buckets`).get();
    return res.value;
  }

  // ── Tasks ──────────────────────────────────────────────────────────

  async listTasks(planId: string) {
    const res = await this.client.api(`/planner/plans/${planId}/tasks`).get();
    return res.value;
  }

  async getTask(taskId: string) {
    return this.client.api(`/planner/tasks/${taskId}`).get();
  }

  async getTaskDetails(taskId: string) {
    return this.client.api(`/planner/tasks/${taskId}/details`).get();
  }

  async createTask(input: PlannerTaskInput) {
    return this.client.api("/planner/tasks").post(input);
  }

  async updateTask(taskId: string, etag: string, updates: PlannerTaskUpdate) {
    return this.client
      .api(`/planner/tasks/${taskId}`)
      .header("If-Match", etag)
      .patch(updates);
  }

  async updateTaskDetails(
    taskId: string,
    etag: string,
    details: PlannerTaskDetails
  ) {
    return this.client
      .api(`/planner/tasks/${taskId}/details`)
      .header("If-Match", etag)
      .patch(details);
  }

  async completeTask(taskId: string) {
    const task = await this.getTask(taskId);
    const etag = task["@odata.etag"];
    return this.updateTask(taskId, etag, { percentComplete: 100 });
  }

  async deleteTask(taskId: string) {
    const task = await this.getTask(taskId);
    const etag = task["@odata.etag"];
    return this.client
      .api(`/planner/tasks/${taskId}`)
      .header("If-Match", etag)
      .delete();
  }

  /**
   * Search tasks by title within a plan.
   * Filters client-side since Planner API doesn't support $filter on title.
   */
  async searchTasks(planId: string, query: string) {
    const tasks = await this.listTasks(planId);
    const lowerQuery = query.toLowerCase();
    return tasks.filter(
      (t: { title: string }) =>
        t.title.toLowerCase().includes(lowerQuery)
    );
  }
}
