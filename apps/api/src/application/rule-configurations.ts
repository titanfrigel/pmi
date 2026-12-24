import { checkRuleConfiguration, DomainError, type RuleConfiguration } from "@pmi/domain";
import type {
  RuleConfigurationStore,
  RuleConfigurationVersion,
} from "./ports/rule-configurations.ts";

type Dependencies = { configurations: RuleConfigurationStore };

export async function createRuleConfiguration(
  { configurations }: Dependencies,
  command: { name: string; document: RuleConfiguration },
): Promise<RuleConfigurationVersion> {
  checkRuleConfiguration(command.document);
  return configurations.create(command.name, command.document);
}

export async function addRuleConfigurationVersion(
  { configurations }: Dependencies,
  command: { configurationId: string; document: RuleConfiguration },
): Promise<RuleConfigurationVersion> {
  checkRuleConfiguration(command.document);
  const added = await configurations.addVersion(command.configurationId, command.document);
  if (!added) {
    throw new DomainError(
      "rule_configuration.not_found",
      `There is no rule configuration ${command.configurationId}.`,
    );
  }
  return added;
}
