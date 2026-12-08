import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { createDatabase } from "./database.js";

const migrationsFolder = fileURLToPath(new URL("../../../drizzle", import.meta.url));

/** Applies pending migrations from apps/api/drizzle; a missing folder means nothing to apply. */
export async function runMigrations(url: string): Promise<void> {
  if (!existsSync(`${migrationsFolder}/meta/_journal.json`)) return;
  const database = createDatabase(url);
  try {
    await migrate(database.db, { migrationsFolder });
  } finally {
    await database.close();
  }
}
