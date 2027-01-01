import { readFileSync } from "node:fs";
import { eq, sql } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createDatabase, type Database } from "./database.ts";
import { importDestinations } from "./destination-store.ts";
import { runMigrations } from "./migrate.ts";
import { destinations } from "./schema/index.ts";

const url = process.env.DATABASE_URL;
const poolOptions = { onIdleClientError: () => {} };
const file = JSON.parse(
  readFileSync(new URL("../../../../../data/destinations.json", import.meta.url), "utf8"),
);

describe.skipIf(url === undefined)("destination store (integration)", () => {
  let database: Database;
  const list = async () => {
    const rows = await database.db.select().from(destinations).orderBy(destinations.id);
    return rows.map((row) => row.document);
  };
  /** PostgreSQL gives a row another `xmin` each time it is written. */
  const rowVersions = () =>
    database.db
      .select({ id: destinations.id, xmin: sql<string>`xmin::text` })
      .from(destinations)
      .orderBy(destinations.id);

  beforeAll(async () => {
    await runMigrations(url as string, poolOptions);
    database = createDatabase(url as string, poolOptions);
    await database.db.delete(destinations);
  });
  afterAll(() => database?.close());

  it("loads the whole file when two instances start together", async () => {
    await Promise.all([importDestinations(database.db), importDestinations(database.db)]);
    expect(await list()).toEqual(file);
  });

  it("makes the table match the file again, writing only what differs", async () => {
    await importDestinations(database.db);
    const before = await rowVersions();
    await database.db.insert(destinations).values({ id: 999, document: file[0] });
    await database.db
      .update(destinations)
      .set({ document: sql`jsonb_set(document, '{name}', '"Old name"')` })
      .where(eq(destinations.id, 7));

    await importDestinations(database.db);

    expect(await list()).toEqual(file);
    const after = await rowVersions();
    expect(after.filter((row, index) => row.xmin !== before[index]?.xmin)).toMatchObject([
      { id: 7 },
    ]);
  });
});
