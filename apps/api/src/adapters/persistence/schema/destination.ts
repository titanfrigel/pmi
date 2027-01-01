import { integer, jsonb, pgTable } from "drizzle-orm/pg-core";
import type { Destination } from "../../../contracts/destination.ts";

export const destinations = pgTable("destinations", {
  id: integer("id").primaryKey(),
  document: jsonb("document").$type<Destination>().notNull(),
});
