import { type BetterAuthOptions, betterAuth } from "better-auth";
import { APIError } from "better-auth/api";
import { fromNodeHeaders } from "better-auth/node";
import type {
  FastifyInstance,
  FastifyReply,
  FastifyRequest,
  onRequestAsyncHookHandler,
} from "fastify";
import type { ZodTypeProvider } from "fastify-type-provider-zod";
import { z } from "zod";
import { type Role, roles } from "../../application/roles.ts";
import type { AppConfig } from "../../config.ts";

const credentials = z.object({ email: z.email(), password: z.string() });
const user = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string(),
  role: z.enum(roles),
});

declare module "fastify" {
  interface FastifyInstance {
    /** Route hook that answers 401 when signed out and 403 when the user has none of these roles. */
    requireRole(...allowed: Role[]): onRequestAsyncHookHandler;
  }
  interface FastifyRequest {
    /** Set by requireRole. */
    user: z.infer<typeof user>;
  }
}

/** Adds the sign-in, sign-out and /api/me routes, and `app.requireRole` for the others. */
export function registerAuth(
  app: FastifyInstance,
  config: AppConfig,
  database: BetterAuthOptions["database"],
): void {
  const auth = betterAuth({
    baseURL: config.authUrl,
    secret: config.authSecret,
    database,
    emailAndPassword: { enabled: true, disableSignUp: true },
    user: { additionalFields: { role: { type: [...roles], input: false } } },
    rateLimit: { enabled: true },
    advanced: {
      database: { generateId: "uuid" },
      useSecureCookies: config.nodeEnv === "production",
      // Set by Cloudflare, in front of Render; a client can put anything in X-Forwarded-For.
      ipAddress: { ipAddressHeaders: ["cf-connecting-ip"] },
    },
    session: { disableSessionRefresh: true },
    // Unexpected errors reach the application's error handler, which logs no personal data.
    onAPIError: { throw: true },
    logger: { disabled: true },
  });

  const forward = async (
    { routeOptions, method, headers, body }: FastifyRequest,
    reply: FastifyReply,
  ) => {
    const response = await auth.handler(
      new Request(new URL(routeOptions.url ?? "", config.authUrl), {
        method,
        headers: fromNodeHeaders(headers),
        ...(body ? { body: JSON.stringify(body) } : {}),
      }),
    );
    if (!response.ok) {
      const { message } = (await response.json()) as { message?: string };
      throw Object.assign(new Error(message), { statusCode: response.status });
    }
    // Better Auth's body repeats the session token, which scripts must not read.
    return reply.status(204).header("set-cookie", response.headers.getSetCookie()).send();
  };

  const routes = app.withTypeProvider<ZodTypeProvider>();
  const tags = ["accounts"];
  // Better Auth has many more endpoints; each one stays closed until an app needs it.
  routes.post(
    "/api/auth/sign-in/email",
    { schema: { summary: "Sign in", tags, body: credentials, response: { 204: z.null() } } },
    forward,
  );
  routes.post(
    "/api/auth/sign-out",
    { schema: { summary: "Sign out", tags, response: { 204: z.null() } } },
    forward,
  );

  app.decorate("requireRole", (...allowed) => async (request) => {
    const session = await auth.api.getSession({ headers: fromNodeHeaders(request.headers) });
    if (!session) throw new APIError("UNAUTHORIZED", { message: "Sign in to continue." });
    if (!allowed.includes(session.user.role)) {
      throw new APIError("FORBIDDEN", { message: "Your role does not give access to this." });
    }
    request.user = session.user;
  });

  routes.get(
    "/api/me",
    {
      onRequest: app.requireRole(...roles),
      schema: { summary: "The signed-in user", tags, response: { 200: user } },
    },
    async (request) => request.user,
  );
}
