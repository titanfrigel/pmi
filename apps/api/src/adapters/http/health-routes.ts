import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod";
import { z } from "zod";
import type { ReadinessProbe } from "../../application/ports/readiness.js";
import { sendProblem } from "./problem-details.js";

const healthResponse = z.object({ status: z.literal("ok") });
const readyResponse = z.object({ status: z.literal("ok"), database: z.literal("ok") });

export const healthRoutes: FastifyPluginAsyncZod<{ readiness: ReadinessProbe }> = async (
  app,
  { readiness },
) => {
  app.get(
    "/health",
    {
      schema: {
        summary: "Liveness check",
        tags: ["health"],
        response: { 200: healthResponse },
      },
    },
    async () => ({ status: "ok" as const }),
  );

  app.get(
    "/health/ready",
    {
      schema: {
        summary: "Readiness check, including the database",
        tags: ["health"],
        response: { 200: readyResponse },
      },
    },
    async (request, reply) => {
      try {
        await readiness.check();
      } catch (error) {
        request.log.warn({ err: error }, "Readiness check failed");
        return sendProblem(reply, {
          type: "about:blank",
          title: "Service Unavailable",
          status: 503,
          detail: "Database unreachable",
        });
      }
      return { status: "ok" as const, database: "ok" as const };
    },
  );
};
