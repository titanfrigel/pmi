import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { renderRoute } from "../test/render-route.tsx";

describe("Layout", () => {
  it("offers a skip link to the main content", async () => {
    renderRoute("/");
    const skip = await screen.findByRole("link", { name: "Skip to main content" });
    expect(skip).toHaveAttribute("href", "#main");
    const main = screen.getByRole("main");
    expect(main).toHaveAttribute("id", "main");
    expect(main).toHaveAttribute("tabindex", "-1");
  });

  it.each(["/", "/does-not-exist"])(
    "states on %s that the partnerships are fictional",
    async (path) => {
      renderRoute(path);
      const banner = await screen.findByRole("banner");
      expect(banner).toHaveTextContent("Educational project: fictional partnerships");
      const french = banner.querySelector('[lang="fr"]');
      expect(french).toHaveTextContent("« Projet pédagogique : partenariats fictifs »");
    },
  );

  it("links the school logo to the home page", async () => {
    renderRoute("/does-not-exist");
    expect(await screen.findByRole("link", { name: "Gale Institute" })).toHaveAttribute(
      "href",
      "/",
    );
  });
});
