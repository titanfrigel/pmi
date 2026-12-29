import { eq } from "drizzle-orm";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import type { AssignmentRunStore } from "../../application/ports/assignment-runs.ts";
import { assignmentInputs, assignmentRuns } from "./schema/index.ts";
import { single } from "./single.ts";

export function createAssignmentRunStore(db: NodePgDatabase): AssignmentRunStore {
  return {
    save: (run) =>
      db.transaction(async (tx) => {
        const { input, result, ...columns } = run;
        // Runs on the same input share one snapshot.
        await tx
          .insert(assignmentInputs)
          .values({ hash: run.inputHash, document: input })
          .onConflictDoNothing();
        const { id, createdAt } = single(
          await tx
            .insert(assignmentRuns)
            .values({ ...columns, assignments: result.assignments, metrics: result.metrics })
            .returning({ id: assignmentRuns.id, createdAt: assignmentRuns.createdAt }),
        );
        return { ...run, id, createdAt };
      }),

    async get(runId) {
      const [found] = await db
        .select({ run: assignmentRuns, input: assignmentInputs.document })
        .from(assignmentRuns)
        .innerJoin(assignmentInputs, eq(assignmentInputs.hash, assignmentRuns.inputHash))
        .where(eq(assignmentRuns.id, runId));
      if (!found) return null;
      const { assignments, metrics, ...columns } = found.run;
      return { ...columns, input: found.input, result: { assignments, metrics } };
    },
  };
}
