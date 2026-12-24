import { eq, max } from "drizzle-orm";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import type { RuleConfigurationStore } from "../../application/ports/rule-configurations.ts";
import { ruleConfigurations, ruleConfigurationVersions } from "./schema/index.ts";
import { single } from "./single.ts";

export function createRuleConfigurationStore(db: NodePgDatabase): RuleConfigurationStore {
  return {
    create: (name, document) =>
      db.transaction(async (tx) => {
        const configuration = single(
          await tx.insert(ruleConfigurations).values({ name }).returning(),
        );
        return single(
          await tx
            .insert(ruleConfigurationVersions)
            .values({ configurationId: configuration.id, version: 1, document })
            .returning(),
        );
      }),

    addVersion: (configurationId, document) =>
      db.transaction(async (tx) => {
        // The lock makes simultaneous saves wait for each other, so each gets the next number.
        const [configuration] = await tx
          .select()
          .from(ruleConfigurations)
          .where(eq(ruleConfigurations.id, configurationId))
          .for("update");
        if (!configuration) return null;
        const { latest } = single(
          await tx
            .select({ latest: max(ruleConfigurationVersions.version) })
            .from(ruleConfigurationVersions)
            .where(eq(ruleConfigurationVersions.configurationId, configurationId)),
        );
        return single(
          await tx
            .insert(ruleConfigurationVersions)
            .values({ configurationId, version: (latest ?? 0) + 1, document })
            .returning(),
        );
      }),

    async getVersion(versionId) {
      const [version] = await db
        .select()
        .from(ruleConfigurationVersions)
        .where(eq(ruleConfigurationVersions.id, versionId));
      return version ?? null;
    },
  };
}
