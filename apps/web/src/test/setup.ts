import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach, vi } from "vitest";

// jsdom has no scrolling, which the router calls after a navigation.
vi.stubGlobal("scrollTo", vi.fn());

afterEach(() => {
  cleanup();
});
