import { createHmac } from "node:crypto";
import { inspect } from "node:util";
import type { FastifyBaseLogger } from "fastify";
import { afterAll, expect, it, vi } from "vitest";
import { buildTestApp } from "../../testing/app.ts";
import { createAccountStore } from "../persistence/accounts.ts";
import { createDatabase } from "../persistence/database.ts";

const unreachable = createDatabase("postgres://pmi:pmi@127.0.0.1:1/pmi", {
  onIdleClientError: () => {},
});
afterAll(() => unreachable.close());

it("logs why a query failed, without the email or the session token it was given", async () => {
  const authSecret = "only-for-tests-only-for-tests-only-for-tests";
  const app = await buildTestApp(
    undefined,
    { authSecret },
    {
      accounts: createAccountStore(unreachable.db),
    },
  );
  const error = vi.spyOn(app.log, "error");
  const console_ = vi.spyOn(console, "error");
  app.setChildLoggerFactory((logger) => logger as FastifyBaseLogger);
  const signature = createHmac("sha256", authSecret).update("session-token").digest("base64");

  const signIn = await app.inject({
    method: "POST",
    url: "/api/auth/sign-in/email",
    payload: { email: "constable@school.example", password: "only-for-tests" },
  });
  const signInLogs = inspect(error.mock.calls, { depth: 9 });
  error.mockClear();
  const me = await app.inject({
    method: "GET",
    url: "/api/me",
    headers: {
      cookie: `better-auth.session_token=${encodeURIComponent(`session-token.${signature}`)}`,
    },
  });
  const meLogs = inspect(error.mock.calls, { depth: 9 });
  await app.close();

  expect([signIn.statusCode, me.statusCode]).toEqual([500, 500]);
  expect(signInLogs).toContain("ECONNREFUSED");
  expect(signInLogs).not.toContain("constable");
  expect(meLogs).toContain("ECONNREFUSED");
  expect(meLogs).not.toContain("session-token");
  expect(console_).not.toHaveBeenCalled();
});
