import { queryOptions, useQuery } from "@tanstack/react-query";
import { api } from "../../lib/api.ts";

/** The signed-in user, or null when signed out. */
export const userQuery = queryOptions({
  queryKey: ["me"],
  queryFn: async () => {
    const { data, response } = await api.GET("/api/me");
    if (!data && response.status !== 401) throw new Error(`GET /api/me: ${response.status}`);
    return data ?? null;
  },
});

export const useUser = () => useQuery(userQuery);
