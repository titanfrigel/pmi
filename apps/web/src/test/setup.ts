import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach, beforeEach, vi } from "vitest";

// jsdom has no scrolling, which the router calls after a navigation.
vi.stubGlobal("scrollTo", vi.fn());

// No test reaches the network: the API answers as if signed out. The API client keeps the `fetch`
// it finds when its module loads, so the tests change what this one answers.
vi.stubGlobal("fetch", vi.fn());
beforeEach(() => {
  vi.mocked(fetch)
    .mockReset()
    .mockImplementation(async () => Response.json({}, { status: 401 }));
});

afterEach(() => {
  cleanup();
});
