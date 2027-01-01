import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod";
import { z } from "zod";
import type { DestinationStore } from "../../application/ports/destinations.ts";
import { type Destination, destinationSchema } from "../../contracts/destination.ts";

// Names the schema in the OpenAPI document, so the typed client has a `Destination` type.
z.globalRegistry.add(destinationSchema, { id: "Destination" });

export const destinationRoutes: FastifyPluginAsyncZod<{
  destinations: DestinationStore<Destination>;
}> = async (app, { destinations }) => {
  app.get(
    "/destinations",
    {
      schema: {
        summary: "Every destination, sorted by id",
        tags: ["destinations"],
        response: { 200: z.array(destinationSchema) },
      },
      // Already validated on import. During a deployment, the old version may read newer records.
      serializerCompiler: () => JSON.stringify,
    },
    () => destinations.list(),
  );
};
