// Architecture layer rules: docs/architecture/overview.md section 10 (ADR 0014, ADR 0015).
/** @type {import('dependency-cruiser').IConfiguration} */
module.exports = {
  forbidden: [
    {
      name: "domain-is-pure",
      comment: "The domain imports nothing outside itself except the standard library.",
      severity: "error",
      from: { path: "^packages/domain/src/", pathNot: "\\.test\\.tsx?$" },
      to: { pathNot: ["^packages/domain/"], dependencyTypesNot: ["core"] },
    },
    {
      name: "application-only-domain",
      comment: "The application layer depends only on itself and the domain.",
      severity: "error",
      from: { path: "^apps/api/src/application/", pathNot: "\\.test\\.tsx?$" },
      to: { pathNot: ["^apps/api/src/application/", "^packages/domain/"] },
    },
    {
      name: "contracts-zod-and-domain",
      comment: "Contracts describe documents with Zod and domain types; any adapter may use them.",
      severity: "error",
      from: { path: "^apps/api/src/contracts/", pathNot: "\\.test\\.tsx?$" },
      to: { pathNot: ["^apps/api/src/contracts/", "^packages/domain/", "node_modules/zod/"] },
    },
    {
      name: "adapters-not-each-other",
      comment: "An adapter does not reach into another adapter; the composition root wires them.",
      severity: "error",
      from: { path: "^apps/api/src/adapters/([^/]+)/", pathNot: "\\.test\\.tsx?$" },
      to: { path: "^apps/api/src/adapters/", pathNot: "^apps/api/src/adapters/$1/" },
    },
    {
      name: "apps-domain-types-only",
      comment: "The web and mobile apps may use domain types, never run domain code.",
      severity: "error",
      from: { path: "^apps/(web|mobile)/" },
      to: { path: "^packages/domain/", dependencyTypesNot: ["type-only"] },
    },
    {
      name: "apps-no-api-internals",
      comment: "Client apps talk to the API through @pmi/api-client only.",
      severity: "error",
      from: { path: "^apps/(web|mobile)/" },
      to: { path: "^apps/api/" },
    },
    {
      name: "apps-not-each-other",
      comment: "The web and mobile apps do not import each other.",
      severity: "error",
      from: { path: "^apps/web/" },
      to: { path: "^apps/mobile/" },
    },
    {
      name: "apps-not-each-other",
      comment: "The web and mobile apps do not import each other.",
      severity: "error",
      from: { path: "^apps/mobile/" },
      to: { path: "^apps/web/" },
    },
    {
      name: "client-no-apps-or-domain",
      comment: "The generated client depends on generated types and openapi-fetch only.",
      severity: "error",
      from: { path: "^packages/api-client/" },
      to: { path: ["^apps/", "^packages/domain/"] },
    },
    {
      name: "design-tokens-is-self-contained",
      comment:
        "The design tokens import nothing outside their package except the standard library.",
      severity: "error",
      from: { path: "^packages/design-tokens/(src|scripts)/", pathNot: "\\.test\\.tsx?$" },
      to: { pathNot: ["^packages/design-tokens/"], dependencyTypesNot: ["core"] },
    },
    {
      name: "no-circular",
      comment: "Circular imports make layers impossible to reason about.",
      severity: "error",
      from: {},
      to: { circular: true },
    },
  ],
  options: {
    doNotFollow: { path: "node_modules" },
    exclude: { path: ["(^|/)dist/", "(^|/)coverage/", "^apps/mobile/android/"] },
    tsPreCompilationDeps: true,
    combinedDependencies: true,
    enhancedResolveOptions: {
      exportsFields: ["exports"],
      conditionNames: ["import", "require", "node", "default", "types"],
      extensions: [".ts", ".tsx", ".js", ".mjs", ".cjs", ".json"],
    },
    reporterOptions: { text: { highlightFocused: true } },
  },
};
