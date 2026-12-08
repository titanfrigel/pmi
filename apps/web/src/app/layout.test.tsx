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

  it("states that the partnerships are fictional, in English and French", async () => {
    renderRoute("/");
    const footer = await screen.findByRole("contentinfo");
    expect(footer).toHaveTextContent("Educational project: fictional partnerships");
    const french = footer.querySelector('[lang="fr"]');
    expect(french).toHaveTextContent("« Projet pédagogique : partenariats fictifs »");
  });
});
