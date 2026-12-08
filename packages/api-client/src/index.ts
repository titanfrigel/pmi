import createClient, { type Client } from "openapi-fetch";
import type { paths } from "./schema.js";

export type { components, paths } from "./schema.js";

export type ApiClientOptions = {
  baseUrl: string;
  fetch?: (input: Request) => Promise<Response>;
};

export type ApiClient = Client<paths>;

/** Typed client for the platform API, generated from apps/api/openapi.json. */
export function createApiClient({ baseUrl, fetch }: ApiClientOptions): ApiClient {
  return createClient<paths>(fetch === undefined ? { baseUrl } : { baseUrl, fetch });
}
