import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { createDatabase, type PoolOptions } from "./database.ts";

export type MigrationSource = {
  migrationsFolder: string;
  /** Schema of drizzle's record of applied migrations; drizzle's default when omitted. */
  migrationsSchema?: string;
};

const appMigrations: MigrationSource = {
  migrationsFolder: fileURLToPath(new URL("../../../drizzle", import.meta.url)),
};

/** Applies pending migrations, by default from apps/api/drizzle; no journal means nothing to apply. */
export async function runMigrations(
  url: string,
  poolOptions: PoolOptions,
  source: MigrationSource = appMigrations,
): Promise<void> {
  if (!existsSync(`${source.migrationsFolder}/meta/_journal.json`)) return;
  const database = createDatabase(url, poolOptions);
  try {
    await migrate(database.db, source);
  } finally {
    await database.close();
  }
}
