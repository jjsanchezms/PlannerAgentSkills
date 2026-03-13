#!/usr/bin/env node
import "dotenv/config";
import { Command } from "commander";
import { createTasksCommand } from "./commands/tasks.js";
import { createPlansCommand, createBucketsCommand, createCategoriesCommand, createGroupsCommand } from "./commands/plans.js";
import { createUsersCommand } from "./commands/users.js";

const program = new Command();

program
  .name("planner-cli")
  .description("CLI tool for managing Microsoft Planner tasks via Graph API")
  .version("1.0.0");

// Register all subcommands
program.addCommand(createTasksCommand());
program.addCommand(createPlansCommand());
program.addCommand(createBucketsCommand());
program.addCommand(createCategoriesCommand());
program.addCommand(createGroupsCommand());
program.addCommand(createUsersCommand());

program.parse();
