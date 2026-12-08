import { sql } from "drizzle-orm";
import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import pg from "pg";
import type { ReadinessProbe } from "../../application/ports/readiness.js";

export type Database = {
  db: NodePgDatabase;
  readiness: ReadinessProbe;
  close(): Promise<void>;
};

export function createDatabase(url: string): Database {
  const pool = new pg.Pool({ connectionString: url });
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
