import { createApiClient } from "@pmi/api-client";
import { useQuery } from "@tanstack/react-query";
import { Outlet } from "react-router";
import { PageBand } from "../../components/page-band.tsx";
import { Button } from "../../components/ui/button.tsx";

const api = createApiClient({ baseUrl: window.location.origin });

/** Loads the destinations, sorted by name, for the catalogue pages below it. */
export function Catalogue() {
  const { data, isError, refetch } = useQuery({
    queryKey: ["destinations"],
    queryFn: async () => {
      const { data, response } = await api.GET("/api/destinations");
      if (!data) throw new Error(`GET /api/destinations answered ${response.status}`);
      return data.toSorted((a, b) => a.name.localeCompare(b.name));
    },
    staleTime: 5 * 60_000,
    // By default the query waits for the network when offline, and the page would say "Loading" for ever.
    networkMode: "always",
  });

  if (data) return <Outlet context={data} />;
  return (
    <div role="status">
      {isError ? (
        <PageBand
          title="The destinations did not load"
          lead="Check your connection, then try again. If it still fails, come back in a few minutes."
        >
          <Button
            size="lg"
            onClick={(event) => {
              // The button disappears while the destinations load: keep the focus on the page.
              event.currentTarget.closest("main")?.focus();
              refetch();
            }}
          >
            Try again
          </Button>
        </PageBand>
      ) : (
        <PageBand compact title="Destinations" lead="Loading…" />
      )}
    </div>
  );
}
