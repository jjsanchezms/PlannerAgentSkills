import { existsSync, readFileSync } from "fs";
import { resolve } from "path";

export interface PlannerConfig {
  clientId?: string;
  tenantId?: string;
  clientSecret?: string;
  groupId?: string;
  planId?: string;
}

/**
 * Resolve a config value with precedence:
 * CLI option > environment variable > .env file (loaded by dotenv) > config.json
 */
export function resolveConfig(cliOptions: Partial<PlannerConfig> = {}): PlannerConfig {
  const fileConfig = loadConfigFile();

  return {
    clientId: cliOptions.clientId ?? process.env.CLIENT_ID ?? fileConfig.clientId,
    tenantId: cliOptions.tenantId ?? process.env.TENANT_ID ?? fileConfig.tenantId,
    clientSecret: cliOptions.clientSecret ?? process.env.CLIENT_SECRET ?? fileConfig.clientSecret,
    groupId: cliOptions.groupId ?? process.env.GROUP_ID ?? fileConfig.groupId,
    planId: cliOptions.planId ?? process.env.PLAN_ID ?? fileConfig.planId,
  };
}

/**
 * Resolve plan ID from CLI option or config, throwing if not found.
 */
export function requirePlanId(cliPlanId?: string): string {
  const planId = cliPlanId ?? process.env.PLAN_ID;
  if (!planId) {
    throw new Error(
      "Plan ID is required. Pass --plan-id or set PLAN_ID in .env"
    );
  }
  return planId;
}

/**
 * Resolve group ID from CLI option or config, throwing if not found.
 */
export function requireGroupId(cliGroupId?: string): string {
  const groupId = cliGroupId ?? process.env.GROUP_ID;
  if (!groupId) {
    throw new Error(
      "Group ID is required. Pass --group-id or set GROUP_ID in .env"
    );
  }
  return groupId;
}

function loadConfigFile(): PlannerConfig {
  const configPath = resolve(process.cwd(), "planner-config.json");
  if (!existsSync(configPath)) return {};

  try {
    const raw = readFileSync(configPath, "utf-8");
    return JSON.parse(raw) as PlannerConfig;
  } catch {
    return {};
  }
}
