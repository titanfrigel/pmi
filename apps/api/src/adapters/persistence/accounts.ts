import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { hashPassword } from "better-auth/crypto";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import { accounts, sessions, users, verifications } from "./schema/index.ts";

const demoUsers: (typeof users.$inferInsert)[] = [
  { name: "Demo student", email: "student@demo.example", role: "student" },
  { name: "Demo administrator", email: "admin@demo.example", role: "admin" },
];

/** Better Auth's storage, in the application's tables. */
export function createAccountStore(db: NodePgDatabase) {
  const schema = { accounts, sessions, users, verifications };
  return drizzleAdapter(db, { provider: "pg", usePlural: true, schema });
}

/** Creates the demo users that are missing, with this password. */
export const createDemoAccounts = (db: NodePgDatabase, password: string) =>
  db.transaction(async (tx) => {
    const created = await tx.insert(users).values(demoUsers).onConflictDoNothing().returning();
    for (const { id } of created) {
      const credential = { userId: id, accountId: id, providerId: "credential" };
      await tx.insert(accounts).values({ ...credential, password: await hashPassword(password) });
    }
  });
