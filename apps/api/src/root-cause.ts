/**
 * The error at the start of a chain of causes. Log this one: Drizzle's own error holds the query
 * parameters, which can be emails or session tokens.
 */
export function rootCause(error: unknown): unknown {
  return error instanceof Error && error.cause !== undefined ? rootCause(error.cause) : error;
}
