import { describe, it, expect, vi, beforeEach } from "vitest";
import { PlannerService } from "../src/planner-service.js";

// Mock Graph client
function createMockClient() {
  const mockResponse = { value: [] };
  const chainable: Record<string, unknown> = {};

  chainable.api = vi.fn().mockReturnValue(chainable);
  chainable.select = vi.fn().mockReturnValue(chainable);
  chainable.top = vi.fn().mockReturnValue(chainable);
  chainable.header = vi.fn().mockReturnValue(chainable);
  chainable.search = vi.fn().mockReturnValue(chainable);
  chainable.get = vi.fn().mockResolvedValue(mockResponse);
  chainable.post = vi.fn().mockResolvedValue({ id: "new-task-id", title: "Test" });
  chainable.patch = vi.fn().mockResolvedValue(undefined);
  chainable.delete = vi.fn().mockResolvedValue(undefined);

  return chainable;
}

describe("PlannerService", () => {
  let mockClient: ReturnType<typeof createMockClient>;
  let service: PlannerService;

  beforeEach(() => {
    mockClient = createMockClient();
    service = new PlannerService(mockClient as any);
  });

  // ── Users ────────────────────────────────────────────────────────

  describe("listUsers", () => {
    it("should list users without search", async () => {
      (mockClient.get as ReturnType<typeof vi.fn>).mockResolvedValue({
        value: [{ id: "u1", displayName: "John" }],
      });

      const result = await service.listUsers();
      expect(mockClient.api).toHaveBeenCalledWith("/users");
      expect(mockClient.select).toHaveBeenCalledWith(
        "id,displayName,mail,userPrincipalName,jobTitle,department"
      );
      expect(result).toHaveLength(1);
      expect(result[0].displayName).toBe("John");
    });

    it("should search users by name", async () => {
      (mockClient.get as ReturnType<typeof vi.fn>).mockResolvedValue({
        value: [{ id: "u1", displayName: "John" }],
      });

      await service.listUsers("John");
      expect(mockClient.header).toHaveBeenCalledWith("ConsistencyLevel", "eventual");
      expect(mockClient.search).toHaveBeenCalledWith('"displayName:John"');
    });
  });

  // ── Groups ───────────────────────────────────────────────────────

  describe("listGroups", () => {
    it("should list groups", async () => {
      (mockClient.get as ReturnType<typeof vi.fn>).mockResolvedValue({
        value: [{ id: "g1", displayName: "Engineering" }],
      });

      const result = await service.listGroups();
      expect(mockClient.api).toHaveBeenCalledWith("/groups");
      expect(result).toHaveLength(1);
    });

    it("should search groups by name", async () => {
      (mockClient.get as ReturnType<typeof vi.fn>).mockResolvedValue({
        value: [],
      });

      await service.listGroups("Marketing");
      expect(mockClient.search).toHaveBeenCalledWith('"displayName:Marketing"');
    });
  });

  // ── Plans ────────────────────────────────────────────────────────

  describe("listPlans", () => {
    it("should list plans for a group", async () => {
      (mockClient.get as ReturnType<typeof vi.fn>).mockResolvedValue({
        value: [{ id: "p1", title: "Sprint 42" }],
      });

      const result = await service.listPlans("group-123");
      expect(mockClient.api).toHaveBeenCalledWith("/groups/group-123/planner/plans");
      expect(result).toHaveLength(1);
    });
  });

  describe("getPlan", () => {
    it("should get a plan by ID", async () => {
      (mockClient.get as ReturnType<typeof vi.fn>).mockResolvedValue({
        id: "p1",
        title: "Sprint 42",
      });

      const result = await service.getPlan("p1");
      expect(mockClient.api).toHaveBeenCalledWith("/planner/plans/p1");
      expect(result.title).toBe("Sprint 42");
    });
  });

  describe("getPlanDetails", () => {
    it("should get plan details", async () => {
      (mockClient.get as ReturnType<typeof vi.fn>).mockResolvedValue({
        categoryDescriptions: { category1: "Bug" },
      });

      const result = await service.getPlanDetails("p1");
      expect(mockClient.api).toHaveBeenCalledWith("/planner/plans/p1/details");
      expect(result.categoryDescriptions.category1).toBe("Bug");
    });
  });

  // ── Buckets ──────────────────────────────────────────────────────

  describe("listBuckets", () => {
    it("should list buckets for a plan", async () => {
      (mockClient.get as ReturnType<typeof vi.fn>).mockResolvedValue({
        value: [{ id: "b1", name: "To Do" }],
      });

      const result = await service.listBuckets("plan-123");
      expect(mockClient.api).toHaveBeenCalledWith("/planner/plans/plan-123/buckets");
      expect(result).toHaveLength(1);
    });
  });

  // ── Tasks ────────────────────────────────────────────────────────

  describe("listTasks", () => {
    it("should list tasks for a plan", async () => {
      (mockClient.get as ReturnType<typeof vi.fn>).mockResolvedValue({
        value: [
          { id: "t1", title: "Task 1", percentComplete: 0 },
          { id: "t2", title: "Task 2", percentComplete: 50 },
        ],
      });

      const result = await service.listTasks("plan-123");
      expect(mockClient.api).toHaveBeenCalledWith("/planner/plans/plan-123/tasks");
      expect(result).toHaveLength(2);
    });
  });

  describe("getTask", () => {
    it("should get a task by ID", async () => {
      (mockClient.get as ReturnType<typeof vi.fn>).mockResolvedValue({
        id: "t1",
        title: "Task 1",
        "@odata.etag": "etag-123",
      });

      const result = await service.getTask("t1");
      expect(mockClient.api).toHaveBeenCalledWith("/planner/tasks/t1");
      expect(result.title).toBe("Task 1");
    });
  });

  describe("createTask", () => {
    it("should create a task", async () => {
      const input = {
        planId: "plan-123",
        title: "New Task",
        priority: 1,
      };

      const result = await service.createTask(input);
      expect(mockClient.api).toHaveBeenCalledWith("/planner/tasks");
      expect(mockClient.post).toHaveBeenCalledWith(input);
      expect(result.id).toBe("new-task-id");
    });
  });

  describe("updateTask", () => {
    it("should update a task with ETag", async () => {
      await service.updateTask("t1", "etag-123", { title: "Updated" });

      expect(mockClient.api).toHaveBeenCalledWith("/planner/tasks/t1");
      expect(mockClient.header).toHaveBeenCalledWith("If-Match", "etag-123");
      expect(mockClient.patch).toHaveBeenCalledWith({ title: "Updated" });
    });
  });

  describe("completeTask", () => {
    it("should fetch ETag and set percentComplete to 100", async () => {
      (mockClient.get as ReturnType<typeof vi.fn>).mockResolvedValue({
        id: "t1",
        "@odata.etag": "etag-456",
      });

      await service.completeTask("t1");

      expect(mockClient.header).toHaveBeenCalledWith("If-Match", "etag-456");
      expect(mockClient.patch).toHaveBeenCalledWith({ percentComplete: 100 });
    });
  });

  describe("deleteTask", () => {
    it("should fetch ETag and delete", async () => {
      (mockClient.get as ReturnType<typeof vi.fn>).mockResolvedValue({
        id: "t1",
        "@odata.etag": "etag-789",
      });

      await service.deleteTask("t1");

      expect(mockClient.header).toHaveBeenCalledWith("If-Match", "etag-789");
      expect(mockClient.delete).toHaveBeenCalled();
    });
  });

  // ── Search ───────────────────────────────────────────────────────

  describe("searchTasks", () => {
    it("should filter tasks by title (case-insensitive)", async () => {
      (mockClient.get as ReturnType<typeof vi.fn>).mockResolvedValue({
        value: [
          { id: "t1", title: "Add OKR view" },
          { id: "t2", title: "Fix login bug" },
          { id: "t3", title: "OKR dashboard" },
        ],
      });

      const result = await service.searchTasks("plan-123", "okr");
      expect(result).toHaveLength(2);
      expect(result[0].title).toBe("Add OKR view");
      expect(result[1].title).toBe("OKR dashboard");
    });

    it("should return empty array when no match", async () => {
      (mockClient.get as ReturnType<typeof vi.fn>).mockResolvedValue({
        value: [{ id: "t1", title: "Something else" }],
      });

      const result = await service.searchTasks("plan-123", "nonexistent");
      expect(result).toHaveLength(0);
    });
  });
});
