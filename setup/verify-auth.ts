#!/usr/bin/env tsx
/**
 * Quick verification script to check Graph API connectivity.
 * Run from the cli/ directory: npx tsx ../setup/verify-auth.ts
 */

import "dotenv/config";
import { createGraphClient } from "../cli/src/graph-client.js";

async function verify() {
  console.log("=== Verifying Microsoft Graph API Connectivity ===\n");

  // Check required env vars
  const vars = ["CLIENT_ID", "TENANT_ID", "CLIENT_SECRET"];
  const missing = vars.filter((v) => !process.env[v]);
  if (missing.length > 0) {
    console.error(`❌ Missing environment variables: ${missing.join(", ")}`);
    console.error("   Set them in cli/.env or export them.");
    process.exit(1);
  }
  console.log("✅ All required environment variables are set\n");

  try {
    const client = createGraphClient();

    // Test 1: List users (verifies User.Read.All)
    console.log("Testing User.Read.All permission...");
    const users = await client.api("/users").top(1).get();
    console.log(`  ✅ User.Read.All — Found ${users.value.length} user(s)\n`);

    // Test 2: List groups (verifies Group.Read.All)
    console.log("Testing Group.Read.All permission...");
    const groups = await client.api("/groups").top(1).get();
    console.log(
      `  ✅ Group.Read.All — Found ${groups.value.length} group(s)\n`
    );

    // Test 3: If PLAN_ID is set, test Tasks.ReadWrite.All
    if (process.env.PLAN_ID) {
      console.log("Testing Tasks.ReadWrite.All permission...");
      const tasks = await client
        .api(`/planner/plans/${process.env.PLAN_ID}/tasks`)
        .top(1)
        .get();
      console.log(
        `  ✅ Tasks.ReadWrite.All — Found ${tasks.value.length} task(s)\n`
      );
    } else {
      console.log(
        "⚠️  PLAN_ID not set — skipping Tasks.ReadWrite.All test\n"
      );
      console.log(
        "   Set PLAN_ID in .env to verify Planner access\n"
      );
    }

    console.log("=== All checks passed! ===");
  } catch (error) {
    console.error("❌ Graph API error:", error);
    process.exit(1);
  }
}

verify();
