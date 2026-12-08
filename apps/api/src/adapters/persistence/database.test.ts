import { describe, expect, it, vi } from "vitest";
import { createPool } from "./database.ts";

const unreachable = "postgres://pmi:pmi@127.0.0.1:1/pmi";

describe("createPool", () => {
  it("reports idle client errors instead of crashing the process", async () => {
    const onIdleClientError = vi.fn();
    const pool = createPool(unreachable, { onIdleClientError });
    const error = new Error("terminating connection due to administrator command");
    try {
      expect(() => pool.emit("error", error)).not.toThrow();
      expect(onIdleClientError).toHaveBeenCalledWith(error);
    } finally {
      await pool.end();
    }
  });

  it("gives up connecting after a bounded time", async () => {
    const pool = createPool(unreachable, { onIdleClientError: () => {} });
    try {
      expect(pool.options.connectionTimeoutMillis).toBe(5000);
    } finally {
      await pool.end();
    }
  });
});
