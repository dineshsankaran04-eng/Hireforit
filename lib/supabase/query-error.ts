import "server-only";

/**
 * Turns a failed read into a thrown error, so the page shows the error screen with
 * "Try again" instead of a misleading empty state ("No plans yet") when the database
 * is unreachable. Logs only the operation and the error code, never row data.
 */
export function queryFailed(operation: string, error: { code?: string; message?: string }): Error {
  console.error(`query failed: ${operation}`, error.code ?? "unknown");
  return new Error(`Could not load ${operation}`);
}
