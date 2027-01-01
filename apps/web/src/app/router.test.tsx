import { act, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { expectNoAxeViolations } from "../test/axe.ts";
import { renderRoute } from "../test/render-route.tsx";

describe("routes", () => {
  it("renders the home page with a level-1 heading", async () => {
    const { container } = renderRoute("/");
    expect(await screen.findByRole("heading", { level: 1 })).toBeInTheDocument();
    await expectNoAxeViolations(container);
  });

  it("renders a not-found page with a way home", async () => {
    const { container } = renderRoute("/does-not-exist");
    expect(await screen.findByRole("heading", { level: 1, name: "Page not found" })).toBeVisible();
    expect(screen.getByRole("link", { name: "Back to the home page" })).toHaveAttribute(
      "href",
      "/",
    );
    await expectNoAxeViolations(container);
  });

  it("moves focus to the main content after navigation", async () => {
    const { router } = renderRoute("/");
    await screen.findByRole("heading", { level: 1 });
    await act(() => router.navigate("/elsewhere"));
    expect(screen.getByRole("main")).toHaveFocus();
  });

  it("leaves focus alone on the first page load", async () => {
    renderRoute("/");
    await screen.findByRole("heading", { level: 1 });
    expect(screen.getByRole("main")).not.toHaveFocus();
  });
});
