/**
 * Output formatting utilities.
 * Default: JSON (machine-parseable for the Copilot agent).
 * Optional: table format for human reading.
 */

export type OutputFormat = "json" | "table";

export function formatOutput(
  data: unknown,
  format: OutputFormat = "json"
): string {
  if (format === "table") {
    return formatTable(data);
  }
  return JSON.stringify(data, null, 2);
}

export function printOutput(
  data: unknown,
  format: OutputFormat = "json"
): void {
  console.log(formatOutput(data, format));
}

export function printError(message: string): void {
  console.error(JSON.stringify({ error: message }));
}

export function printSuccess(message: string, data?: unknown): void {
  const output: Record<string, unknown> = { success: true, message };
  if (data !== undefined) output.data = data;
  console.log(JSON.stringify(output, null, 2));
}

// Simple table formatter for arrays of objects
function formatTable(data: unknown): string {
  if (!Array.isArray(data)) {
    return JSON.stringify(data, null, 2);
  }

  if (data.length === 0) return "(no results)";

  const items = data as Record<string, unknown>[];
  const keys = Object.keys(items[0]);

  // Calculate column widths
  const widths: Record<string, number> = {};
  for (const key of keys) {
    widths[key] = Math.max(
      key.length,
      ...items.map((item) => String(item[key] ?? "").length)
    );
    widths[key] = Math.min(widths[key], 50); // cap at 50 chars
  }

  // Header
  const header = keys.map((k) => k.padEnd(widths[k])).join("  ");
  const separator = keys.map((k) => "─".repeat(widths[k])).join("──");

  // Rows
  const rows = items.map((item) =>
    keys
      .map((k) => String(item[k] ?? "").substring(0, 50).padEnd(widths[k]))
      .join("  ")
  );

  return [header, separator, ...rows].join("\n");
}
