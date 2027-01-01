import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { buildApp } from "../src/app.ts";
import { loadConfig } from "../src/config.ts";

type Json = null | boolean | number | string | Json[] | { [key: string]: Json };

function sortKeys(value: Json): Json {
  if (Array.isArray(value)) return value.map(sortKeys);
  if (value !== null && typeof value === "object") {
    return Object.fromEntries(
      Object.keys(value)
        .sort()
        .map((key) => [key, sortKeys(value[key] as Json)]),
    );
  }
  return value;
}

const config = loadConfig({
  NODE_ENV: "production",
  DATABASE_URL: "postgres://openapi:openapi@localhost:5432/openapi",
  LOG_LEVEL: "fatal",
});
const app = await buildApp({
  config,
  readiness: { check: async () => {} },
  destinations: { list: async () => [] },
});
await app.ready();
const document = sortKeys(app.swagger() as unknown as Json);
await app.close();

const target = process.argv[2] ?? fileURLToPath(new URL("../openapi.json", import.meta.url));
writeFileSync(target, `${JSON.stringify(document, null, 2)}\n`);
console.log(`openapi: wrote ${target}`);
