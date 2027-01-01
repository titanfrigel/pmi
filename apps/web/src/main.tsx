import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { RouterProvider } from "react-router/dom";
import { createAppRouter } from "./app/router.tsx";
import "./styles.css";

const container = document.getElementById("root");
if (container === null) throw new Error("Missing #root element");

// By default a request waits for the network when offline, and the page would say "Loading" for ever.
const networkMode = "always";
const queryClient = new QueryClient({
  defaultOptions: { queries: { networkMode }, mutations: { networkMode } },
});

createRoot(container).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={createAppRouter()} />
    </QueryClientProvider>
  </StrictMode>,
);
