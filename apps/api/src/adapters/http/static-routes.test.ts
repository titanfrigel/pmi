import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { FastifyInstance } from "fastify";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { buildTestApp } from "../../testing/app.ts";

let webDistDir: string;
let app: FastifyInstance | undefined;

beforeAll(() => {
  webDistDir = mkdtempSync(join(tmpdir(), "pmi-web-"));
  writeFileSync(join(webDistDir, "index.html"), "<!doctype html><title>shell</title>");
  writeFileSync(join(webDistDir, "app.js"), "console.log('app');");
});
afterAll(() => {
  rmSync(webDistDir, { recursive: true, force: true });
});
afterEach(async () => {
  await app?.close();
});

describe("web app serving", () => {
  it("serves built assets", async () => {
    app = await buildTestApp(undefined, { webDistDir });
    const response = await app.inject({ method: "GET", url: "/app.js" });
    expect(response.statusCode).toBe(200);
    expect(response.body).toContain("console.log");
  });

  it("returns the app shell for client-side routes", async () => {
    app = await buildTestApp(undefined, { webDistDir });
    const response = await app.inject({ method: "GET", url: "/some/page" });
    expect(response.statusCode).toBe(200);
    expect(response.headers["content-type"]).toMatch(/^text\/html/);
    expect(response.body).toContain("<title>shell</title>");
  });

  it("keeps problem details for unknown API routes", async () => {
    app = await buildTestApp(undefined, { webDistDir });
    const response = await app.inject({ method: "GET", url: "/api/nope" });
    expect(response.statusCode).toBe(404);
    expect(response.headers["content-type"]).toMatch(/^application\/problem\+json/);
  });
});
