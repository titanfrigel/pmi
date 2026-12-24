import type { RuleConfiguration } from "@pmi/domain";

export type RuleConfigurationVersion = {
  id: string;
  configurationId: string;
  /** Starts at 1 in each configuration. */
  version: number;
  document: RuleConfiguration;
  createdAt: Date;
};

/** Stored versions never change; a new document is a new version. */
export type RuleConfigurationStore = {
  /** Creates a configuration with its version 1. */
  create(name: string, document: RuleConfiguration): Promise<RuleConfigurationVersion>;
  /** Null when the configuration does not exist. */
  addVersion(
    configurationId: string,
    document: RuleConfiguration,
  ): Promise<RuleConfigurationVersion | null>;
  getVersion(versionId: string): Promise<RuleConfigurationVersion | null>;
};
