import { Command } from "commander";
import { createGraphClient } from "../graph-client.js";
import { PlannerService } from "../planner-service.js";
import { printOutput, printError, type OutputFormat } from "../utils/output.js";
import { requireGroupId, requirePlanId } from "../utils/config.js";

function getService(): PlannerService {
  return new PlannerService(createGraphClient());
}

export function createPlansCommand(): Command {
  const plans = new Command("plans").description("Manage Planner plans");

  plans
    .command("list")
    .description("List all Planner plans for a group")
    .option("--group-id <id>", "Group ID (or set GROUP_ID env var)")
    .option("--format <format>", "Output format: json | table", "json")
    .action(async (opts) => {
      try {
        const groupId = requireGroupId(opts.groupId);
        const service = getService();
        const result = await service.listPlans(groupId);

        const simplified = result.map(
          (p: { id: string; title: string; createdDateTime: string; owner: string }) => ({
            id: p.id,
            title: p.title,
            created: p.createdDateTime,
            owner: p.owner,
          })
        );

        printOutput(simplified, opts.format as OutputFormat);
      } catch (e) {
        printError(e instanceof Error ? e.message : String(e));
        process.exit(1);
      }
    });

  plans
    .command("get <planId>")
    .description("Get details of a specific plan")
    .option("--format <format>", "Output format: json | table", "json")
    .action(async (planId: string, opts) => {
      try {
        const service = getService();
        const plan = await service.getPlan(planId);
        printOutput(plan, opts.format as OutputFormat);
      } catch (e) {
        printError(e instanceof Error ? e.message : String(e));
        process.exit(1);
      }
    });

  return plans;
}

export function createBucketsCommand(): Command {
  const buckets = new Command("buckets").description("Manage Planner buckets");

  buckets
    .command("list")
    .description("List all buckets in a plan")
    .option("--plan-id <id>", "Plan ID (or set PLAN_ID env var)")
    .option("--format <format>", "Output format: json | table", "json")
    .action(async (opts) => {
      try {
        const planId = requirePlanId(opts.planId);
        const service = getService();
        const result = await service.listBuckets(planId);

        const simplified = result.map(
          (b: { id: string; name: string; orderHint: string; planId: string }) => ({
            id: b.id,
            name: b.name,
            planId: b.planId,
          })
        );

        printOutput(simplified, opts.format as OutputFormat);
      } catch (e) {
        printError(e instanceof Error ? e.message : String(e));
        process.exit(1);
      }
    });

  return buckets;
}

export function createCategoriesCommand(): Command {
  const categories = new Command("categories").description("Manage plan categories (color labels)");

  categories
    .command("list")
    .description("List category labels defined in a plan")
    .option("--plan-id <id>", "Plan ID (or set PLAN_ID env var)")
    .option("--format <format>", "Output format: json | table", "json")
    .action(async (opts) => {
      try {
        const planId = requirePlanId(opts.planId);
        const service = getService();
        const details = await service.getPlanDetails(planId);
        const categories = details.categoryDescriptions ?? {};

        // Only show categories with labels
        const named = Object.fromEntries(
          Object.entries(categories).filter(([, v]) => v)
        );

        printOutput(named, opts.format as OutputFormat);
      } catch (e) {
        printError(e instanceof Error ? e.message : String(e));
        process.exit(1);
      }
    });

  return categories;
}

export function createGroupsCommand(): Command {
  const groups = new Command("groups").description("List Microsoft 365 groups");

  groups
    .command("list")
    .description("List Microsoft 365 groups (teams)")
    .option("--search <query>", "Filter groups by name")
    .option("--format <format>", "Output format: json | table", "json")
    .action(async (opts) => {
      try {
        const service = getService();
        const result = await service.listGroups(opts.search);

        const simplified = result.map(
          (g: { id: string; displayName: string; description: string; mail: string }) => ({
            id: g.id,
            name: g.displayName,
            description: g.description,
            mail: g.mail,
          })
        );

        printOutput(simplified, opts.format as OutputFormat);
      } catch (e) {
        printError(e instanceof Error ? e.message : String(e));
        process.exit(1);
      }
    });

  return groups;
}
