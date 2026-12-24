import type { RuleConfiguration } from "@pmi/domain";
import { describe, expect, it } from "vitest";
import { sampleConfiguration } from "../testing/assignment.ts";
import { createMemoryStores } from "../testing/stores.ts";
import { addRuleConfigurationVersion, createRuleConfiguration } from "./rule-configurations.ts";

const invalid: RuleConfiguration = { ...sampleConfiguration, tieBreaks: ["unknown"] };
const code = (value: string) => expect.objectContaining({ code: value });

describe("rule configurations", () => {
  it("creates version 1, then adds version 2 without changing the first", async () => {
    const stores = createMemoryStores();
    const first = await createRuleConfiguration(stores, {
      name: "Standard",
      document: sampleConfiguration,
    });
    const changed = { ...sampleConfiguration, tieBreaks: [] };
    const second = await addRuleConfigurationVersion(stores, {
      configurationId: first.configurationId,
      document: changed,
    });
    expect([first.version, second.version]).toEqual([1, 2]);
    expect((await stores.configurations.getVersion(first.id))?.document).toEqual(
      sampleConfiguration,
    );
    expect(second.document).toEqual(changed);
  });

  it("never stores an invalid document", async () => {
    const stores = createMemoryStores();
    await expect(
      createRuleConfiguration(stores, { name: "Broken", document: invalid }),
    ).rejects.toThrow(code("rule_configuration.invalid"));
    expect(stores.storedVersions.size).toBe(0);

    const { configurationId } = await createRuleConfiguration(stores, {
      name: "Standard",
      document: sampleConfiguration,
    });
    await expect(
      addRuleConfigurationVersion(stores, { configurationId, document: invalid }),
    ).rejects.toThrow(code("rule_configuration.invalid"));
    expect(stores.storedVersions.size).toBe(1);
  });

  it("refuses a version of an unknown configuration", async () => {
    await expect(
      addRuleConfigurationVersion(createMemoryStores(), {
        configurationId: "unknown",
        document: sampleConfiguration,
      }),
    ).rejects.toThrow(code("rule_configuration.not_found"));
  });
});
