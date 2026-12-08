import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod";
import { z } from "zod";

const healthResponse = z.object({ status: z.literal("ok") });

export const healthRoutes: FastifyPluginAsyncZod = async (app) => {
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
};
