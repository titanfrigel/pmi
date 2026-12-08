// Fails when apps/api/openapi.json or the generated client types are out of date.
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const root = new URL("..", import.meta.url);
const committedSpec = new URL("apps/api/openapi.json", root);
const committedTypes = new URL("packages/api-client/src/schema.d.ts", root);
const temp = mkdtempSync(join(tmpdir(), "pmi-openapi-"));
const freshSpec = join(temp, "openapi.json");
const freshTypes = join(temp, "schema.d.ts");

function run(cwd, args) {
  execFileSync(process.execPath, args, {
    cwd: new URL(cwd, root),
    stdio: ["ignore", "ignore", "inherit"],
  });
}

function normalise(text) {
  return text.replaceAll("\r\n", "\n");
}

try {
  run("apps/api/", ["--import", "tsx", "scripts/export-openapi.ts", freshSpec]);
  run("packages/api-client/", [
    "node_modules/openapi-typescript/bin/cli.js",
    freshSpec,
    "-o",
    freshTypes,
  ]);
  const drift =
    normalise(readFileSync(committedSpec, "utf8")) !== normalise(readFileSync(freshSpec, "utf8")) ||
    normalise(readFileSync(committedTypes, "utf8")) !== normalise(readFileSync(freshTypes, "utf8"));
  if (drift) {
    console.error('OpenAPI drift: run "pnpm openapi" and commit the result');
    process.exitCode = 1;
  } else {
    console.log("openapi: up to date");
  }
} finally {
  rmSync(temp, { recursive: true, force: true });
}
