import { act, fireEvent, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { MemoryRouter } from "react-router";
import { describe, expect, it, vi } from "vitest";
import { expectNoAxeViolations } from "../../test/axe.ts";
import { DestinationMap } from "./destination-map.tsx";

const mapLibre = vi.hoisted(() => ({
  fitBounds: vi.fn(),
  getCanvas: () => document.body,
  onError: (_event: { target: object | null }) => {},
}));

// jsdom has no WebGL: the real map is checked in a browser.
vi.mock("react-map-gl/maplibre", () => ({
  Map: (props: { children: ReactNode; onError: typeof mapLibre.onError }) => {
    mapLibre.onError = props.onError;
    return <div>{props.children}</div>;
  },
  Marker: ({ children }: { children: ReactNode }) => children,
  useMap: () => ({ current: mapLibre }),
}));

const place = { country: "", countryCode: "", continent: "Europe" as const };
const destinations = [
  {
    slug: "tongji-university",
    name: "Tongji University",
    location: { ...place, city: "Shanghai", latitude: 31, longitude: 121 },
  },
  {
    slug: "university-of-regina",
    name: "University of Regina",
    location: { ...place, city: "Regina", latitude: 50, longitude: -104 },
  },
];

function renderMap(shown = destinations) {
  return render(<DestinationMap destinations={shown} />, { wrapper: MemoryRouter });
}

describe("DestinationMap", () => {
  it("links each point to its destination, in the order of the list", async () => {
    const { container } = renderMap();
    const links = screen.getAllByRole("link", { name: /University/ });
    expect(links.map((link) => link.getAttribute("href"))).toEqual([
      "/destinations/tongji-university",
      "/destinations/university-of-regina",
    ]);
    expect(links[0]).toHaveAccessibleName("Tongji University, Shanghai");
    await expectNoAxeViolations(container);
  });

  it("offers a way past the map", () => {
    const { container } = renderMap();
    const target = screen.getByRole("link", { name: "Skip the map" }).getAttribute("href");
    expect(container.querySelector(target ?? "")).toHaveAttribute("tabindex", "-1");
  });

  it("shows all the destinations, or the world without any", () => {
    const { rerender } = renderMap();
    expect(mapLibre.fitBounds).toHaveBeenLastCalledWith([-104, 31, 121, 50], expect.anything());
    rerender(<DestinationMap destinations={[]} />);
    expect(mapLibre.fitBounds).toHaveBeenLastCalledWith([-170, -50, 180, 65], expect.anything());
  });

  it("does not move the map again for an equal list", () => {
    const { rerender } = renderMap();
    mapLibre.fitBounds.mockClear();
    rerender(<DestinationMap destinations={[...destinations]} />);
    expect(mapLibre.fitBounds).not.toHaveBeenCalled();
  });

  it("labels the focused point until Escape is pressed, whatever the pointer does", () => {
    renderMap();
    const [tongji, regina] = screen.getAllByRole("link", { name: /University/ });
    const label = screen.getByText("Tongji University, Shanghai");
    expect(label).not.toBeVisible();
    fireEvent.focus(tongji as HTMLElement);
    fireEvent.mouseEnter(regina as HTMLElement);
    fireEvent.mouseLeave(regina as HTMLElement);
    expect(label).toBeVisible();
    fireEvent.keyDown(document.body, { key: "Escape" });
    expect(label).not.toBeVisible();
  });

  it("keeps the points without the background, and leaves the page to the list without a map", () => {
    renderMap();
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
    act(() => mapLibre.onError({ target: {} }));
    expect(screen.getByRole("status")).toHaveTextContent("The map did not load properly.");
    expect(screen.getAllByRole("link", { name: /University/ })).toHaveLength(2);
    act(() => mapLibre.onError({ target: null }));
    expect(screen.getByRole("alert")).toHaveTextContent("The map did not load.");
    expect(screen.queryByRole("region")).not.toBeInTheDocument();
  });
});
