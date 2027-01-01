import { createBrowserRouter, type RouteObject } from "react-router";
import { SignInPage } from "../features/account/sign-in-page.tsx";
import { Catalogue } from "../features/catalogue/catalogue.tsx";
import { DestinationPage } from "../features/catalogue/destination-page.tsx";
import { DestinationsPage } from "../features/catalogue/destinations-page.tsx";
import { HomePage } from "../pages/home-page.tsx";
import { NotFoundPage } from "../pages/not-found-page.tsx";
import { Layout } from "./layout.tsx";

export const routes: RouteObject[] = [
  {
    element: <Layout />,
    children: [
      { index: true, element: <HomePage /> },
      {
        path: "destinations",
        element: <Catalogue />,
        children: [
          { index: true, element: <DestinationsPage /> },
          { path: ":slug", element: <DestinationPage /> },
        ],
      },
      { path: "sign-in", element: <SignInPage /> },
      { path: "*", element: <NotFoundPage /> },
    ],
  },
];

export function createAppRouter() {
  return createBrowserRouter(routes);
}
