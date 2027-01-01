import { createApiClient } from "@pmi/api-client";

/** The typed client of the API, which serves this app from the same address. */
export const api = createApiClient({ baseUrl: window.location.origin });
