import { Command } from "commander";
import { createGraphClient } from "../graph-client.js";
import { PlannerService } from "../planner-service.js";
import { printOutput, printError, type OutputFormat } from "../utils/output.js";

function getService(): PlannerService {
  return new PlannerService(createGraphClient());
}

export function createUsersCommand(): Command {
  const users = new Command("users").description("Manage Microsoft 365 users");

  users
    .command("list")
    .description("List users in the Microsoft 365 directory")
    .option("--search <query>", "Filter users by display name")
    .option("--format <format>", "Output format: json | table", "json")
    .action(async (opts) => {
      try {
        const service = getService();
        const result = await service.listUsers(opts.search);

        const simplified = result.map(
          (u: {
            id: string;
            displayName: string;
            mail: string;
            userPrincipalName: string;
            jobTitle: string;
            department: string;
          }) => ({
            id: u.id,
            name: u.displayName,
            email: u.mail ?? u.userPrincipalName,
            jobTitle: u.jobTitle,
            department: u.department,
          })
        );

        printOutput(simplified, opts.format as OutputFormat);
      } catch (e) {
        printError(e instanceof Error ? e.message : String(e));
        process.exit(1);
      }
    });

  return users;
}
