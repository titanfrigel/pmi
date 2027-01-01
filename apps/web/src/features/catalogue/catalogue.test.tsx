import { fireEvent, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoAxeViolations } from "../../test/axe.ts";
import { renderRoute } from "../../test/render-route.tsx";
import type { Destination } from "./destination.ts";

function destination(
  name: string,
  location: Pick<Destination["location"], "city" | "country" | "continent">,
  teachingLanguages: string[],
  monthlyTotalEur: number,
  english: { ielts: number; toeic: number },
): Destination {
  const photo = {
    url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/0/00/A.jpg/1920px-A.jpg",
    page: "https://commons.wikimedia.org/wiki/File:A.jpg",
    author: "Ada",
    license: "CC BY 4.0" as const,
    licenseUrl: "https://creativecommons.org/licenses/by/4.0",
    alt: `Campus of ${name}`,
  };
  return {
    id: 1,
    slug: name.toLowerCase().replaceAll(" ", "-"),
    name,
    wikidataId: "Q1",
    website: "https://www.example.org/",
    location: { ...location, countryCode: "AAA", latitude: 12.5, longitude: -3.25 },
    description: `${name} is a public university.`,
    fieldsTaught: ["Computer science", "Physics"],
    teachingLanguages,
    localLife: "A small town by the sea.",
    costOfLiving: {
      housingEur: monthlyTotalEur - 250,
      foodEur: 200,
      transportEur: 50,
      monthlyTotalEur,
      cityBand: "regional",
    },
    photos: {
      campus: photo,
      city: {
        ...photo,
        url: "https://upload.wikimedia.org/wikipedia/commons/0/00/B.jpg",
        license: "Public domain",
        licenseUrl: null,
        alt: `View of ${location.city}`,
      },
    },
    sources: {
      identity: "https://www.wikidata.org/wiki/Q1",
      coordinates: "https://www.wikidata.org/wiki/Q1#P625",
      description: ["https://en.wikipedia.org/wiki/A"],
      costOfLiving: ["https://databank.worldbank.org/source/icp-2021"],
    },
    fictional: {
      selectivityTier: 3,
      seats: 11,
      requirements: { gpa: 3, english, localLanguage: { language: "Spanish", level: "B2" } },
      stay: { duration: "Full academic year", period: "September to June" },
      extraFeesEurPerYear: 1250,
    },
    contentReviewed: false,
  };
}

const spain = { city: "Vigo", country: "Spain", continent: "Europe" } as const;
const japan = { city: "Kobe", country: "Japan", continent: "Asia" } as const;
const destinations = [
  destination("Vigo Tech", spain, ["Spanish"], 590, { ielts: 5, toeic: 550 }),
  destination("Kobe Tech", japan, ["English", "Japanese"], 900, { ielts: 6, toeic: 750 }),
  destination("Madrid Tech", spain, ["English"], 1100, { ielts: 7, toeic: 880 }),
  destination("Avila Tech", spain, ["English", "Spanish"], 600, { ielts: 6, toeic: 750 }),
];

const answer: typeof fetch = async (request) =>
  (request as Request).url.endsWith("/api/destinations")
    ? Response.json(destinations)
    : Response.json({}, { status: 401 });

const shownNames = async () =>
  (await screen.findAllByRole("heading", { level: 3 })).map((heading) => heading.textContent);

beforeEach(() => {
  vi.mocked(fetch).mockImplementation(answer);
});

describe("destination list", () => {
  it("lists every destination by name", async () => {
    const { container } = renderRoute("/destinations");
    expect(await screen.findByText("4 of 4 destinations")).toBeVisible();
    expect(await shownNames()).toEqual(["Avila Tech", "Kobe Tech", "Madrid Tech", "Vigo Tech"]);
    expect(document.title).toBe("Destinations | Gale Institute");
    await expectNoAxeViolations(container);
  });

  it.each([
    ["continent=Asia", ["Kobe Tech"]],
    ["country=Spain", ["Avila Tech", "Madrid Tech", "Vigo Tech"]],
    ["language=Spanish", ["Avila Tech", "Vigo Tech"]],
    ["cost=600", ["Avila Tech", "Vigo Tech"]],
    ["english=6", ["Avila Tech", "Kobe Tech", "Vigo Tech"]],
    ["continent=Europe&language=English&english=6", ["Avila Tech"]],
  ])("reads %s from the address", async (search, names) => {
    renderRoute(`/destinations?${search}`);
    expect(await shownNames()).toEqual(names);
  });

  it("adds a filter to the address without a history entry or a focus change", async () => {
    const { router } = renderRoute("/destinations?continent=Europe");
    const level = await screen.findByRole("combobox", { name: "Your English level" });
    level.focus();
    fireEvent.change(level, { target: { value: "6" } });
    expect(await screen.findByText("2 of 4 destinations")).toBeVisible();
    expect(level).toHaveDisplayValue("IELTS 6.0 or TOEIC 750");
    expect(level).toHaveFocus();
    expect(router.state.location.search).toBe("?continent=Europe&english=6");
    expect(router.state.historyAction).toBe("REPLACE");
  });

  it("says when nothing matches, and clears the filters", async () => {
    const { router } = renderRoute("/destinations?continent=Asia&language=Spanish");
    expect(await screen.findByText(/No destination matches/)).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Clear the filters" }));
    expect(await screen.findByText("4 of 4 destinations")).toHaveFocus();
    expect(router.state.location.search).toBe("");
    expect(screen.queryByRole("button", { name: /Clear/ })).not.toBeInTheDocument();
  });

  it("says when the destinations did not load, and tries again", async () => {
    vi.mocked(fetch).mockImplementation(async () => Response.json({}, { status: 500 }));
    renderRoute("/destinations");
    const again = await screen.findByRole("button", { name: "Try again" });
    vi.mocked(fetch).mockImplementation(answer);
    fireEvent.click(again);
    expect(screen.getByRole("main")).toHaveFocus();
    expect(await screen.findByText("4 of 4 destinations")).toBeVisible();
  });
});

describe("destination page", () => {
  it("shows the record, its sources and its photo credits", async () => {
    const { container, router } = renderRoute("/destinations");
    fireEvent.click(await screen.findByRole("link", { name: "Kobe Tech" }));
    expect(await screen.findByRole("heading", { level: 1, name: "Kobe Tech" })).toBeVisible();
    expect(router.state.location.pathname).toBe("/destinations/kobe-tech");
    expect(document.title).toBe("Kobe Tech | Gale Institute");

    expect(screen.getByRole("img", { name: "Campus of Kobe Tech" })).toHaveAttribute(
      "src",
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/0/00/A.jpg/960px-A.jpg",
    );
    expect(screen.getByText("Public domain")).toBeVisible();
    expect(screen.getByRole("link", { name: "CC BY 4.0" })).toHaveAttribute(
      "href",
      "https://creativecommons.org/licenses/by/4.0",
    );
    expect(screen.getByRole("link", { name: "en.wikipedia.org" })).toHaveAttribute(
      "href",
      "https://en.wikipedia.org/wiki/A",
    );
    expect(screen.getByRole("heading", { name: "Exchange conditions (fictional)" })).toBeVisible();
    expect(screen.getByText(/We invented these conditions/)).toBeVisible();
    expect(screen.getByText("IELTS 6.0 or TOEIC 750, and Spanish B2")).toBeVisible();
    await expectNoAxeViolations(container);
  });

  it("shows the not-found page for an unknown destination", async () => {
    renderRoute("/destinations/nowhere");
    expect(await screen.findByRole("heading", { level: 1, name: "Page not found" })).toBeVisible();
    expect(document.title).toBe("Page not found | Gale Institute");
  });
});
