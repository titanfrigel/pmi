import { readFile } from "node:fs/promises";
import { ne, notInArray, sql } from "drizzle-orm";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import { z } from "zod";
import type { DestinationStore } from "../../application/ports/destinations.ts";
import { type Destination, destinationSchema } from "../../contracts/destination.ts";
import { destinations } from "./schema/index.ts";

const file = new URL("../../../../../data/destinations.json", import.meta.url);
const fileSchema = z
  .array(destinationSchema)
  .min(1)
  .refine((all) => new Set(all.map(({ id }) => id)).size === all.length, "Two records share an id");

/** Makes the table match `data/destinations.json`, writing only what differs. */
export async function importDestinations(db: NodePgDatabase): Promise<void> {
  const documents = fileSchema.parse(JSON.parse(await readFile(file, "utf8")));
  const incoming = sql`excluded.document`;
  const rows = documents.map((document) => ({ id: document.id, document }));
  await db.transaction(async (tx) => {
    // Two versions of the application may start together during a deployment.
    await tx.execute(sql`lock table ${destinations} in share row exclusive mode`);
    const ids = rows.map(({ id }) => id);
    await tx.delete(destinations).where(notInArray(destinations.id, ids));
    await tx
      .insert(destinations)
      .values(rows)
      .onConflictDoUpdate({
        target: destinations.id,
        set: { document: incoming },
        setWhere: ne(destinations.document, incoming),
      });
  });
}

export function createDestinationStore(db: NodePgDatabase): DestinationStore<Destination> {
  return {
    async list() {
      const rows = await db.select().from(destinations).orderBy(destinations.id);
      return rows.map((row) => row.document);
    },
  };
}
