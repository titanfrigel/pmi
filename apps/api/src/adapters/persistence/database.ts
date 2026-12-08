import { sql } from "drizzle-orm";
import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import pg from "pg";
import type { ReadinessProbe } from "../../application/ports/readiness.ts";

export type Database = {
  db: NodePgDatabase;
  readiness: ReadinessProbe;
  close(): Promise<void>;
};

export type PoolOptions = {
  /** Called when an idle pooled connection fails, for example when the server closes it. */
  onIdleClientError(error: Error): void;
};

/**
 * A connection pool that survives the database dropping idle connections: pg re-emits those
 * failures as pool "error" events, which crash the process when nothing listens.
 */
export function createPool(url: string, options: PoolOptions): pg.Pool {
  const pool = new pg.Pool({ connectionString: url, connectionTimeoutMillis: 5000 });
  pool.on("error", options.onIdleClientError);
  return pool;
}

export function createDatabase(url: string, options: PoolOptions): Database {
  const pool = createPool(url, options);
  const db = drizzle({ client: pool });
  return {
    db,
    readiness: {
      async check() {
        await db.execute(sql`select 1`);
      },
    },
    close: () => pool.end(),
  };
}
