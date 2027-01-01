import { useRef } from "react";
import { Link, useOutletContext, useSearchParams } from "react-router";
import { PageBand } from "../../components/page-band.tsx";
import { Button } from "../../components/ui/button.tsx";
import { Field, FieldLabel } from "../../components/ui/field.tsx";
import { NativeSelect, NativeSelectOption } from "../../components/ui/native-select.tsx";
import { type Destination, formatEnglish, formatEuros, formatLevels } from "./destination.ts";
import { DestinationMap } from "./destination-map.tsx";

// No history entry per filter and no scrolling. Without `flushSync`, a select loses fast key presses.
const inPlace = { replace: true, preventScrollReset: true, flushSync: true };

/** The value in the URL, then the text to show. */
type Option = [string, string];
const plain = (value: string): Option => [value, value];
const costs = [400, 600, 800, 1000].map(
  (cost): Option => [`${cost}`, `Up to ${formatEuros(cost)}`],
);

/** A list of choices kept in the URL parameter `name`. Repeated options are shown once, in order. */
function Filter({ name, label, options }: { name: string; label: string; options: Option[] }) {
  const [params, setParams] = useSearchParams();
  const value = params.get(name) ?? "";
  // The value in the address comes first: it filters the list even when it is not an option.
  const sorted = [...new Map([plain(value), ["", "Any"], ...options])].sort(([a], [b]) =>
    a.localeCompare(b, "en", { numeric: true }),
  );
  return (
    <Field>
      <FieldLabel htmlFor={name}>{label}</FieldLabel>
      <NativeSelect
        id={name}
        value={value}
        onChange={({ target }) => {
          if (target.value) params.set(name, target.value);
          else params.delete(name);
          setParams(params, inPlace);
        }}
      >
        {sorted.map(([value, text]) => (
          <NativeSelectOption key={value} value={value}>
            {text}
          </NativeSelectOption>
        ))}
      </NativeSelect>
    </Field>
  );
}

function DestinationRow({ slug, name, location, ...destination }: Destination) {
  const facts = [
    ["Taught in", destination.teachingLanguages.join(", ")],
    ["Estimated cost", `${formatEuros(destination.costOfLiving.monthlyTotalEur)} a month`],
    ["Minimum level (fictional)", formatLevels(destination.fictional.requirements)],
  ];
  return (
    <li className="relative grid gap-x-8 gap-y-3 p-4 hover:bg-secondary sm:px-6 lg:grid-cols-[2fr_3fr]">
      <div>
        <h3 className="font-display text-heading-3">
          <Link
            to={`/destinations/${slug}`}
            className="text-primary-strong underline underline-offset-4 after:absolute after:inset-0"
          >
            {name}
          </Link>
        </h3>
        <p className="mt-1">{`${location.city}, ${location.country}`}</p>
      </div>
      <dl className="grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-[1fr_1fr_2fr]">
        {facts.map(([term, value]) => (
          <div key={term} className="max-sm:last:col-span-2">
            <dt className="text-body-s text-muted-foreground">{term}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    </li>
  );
}

export function DestinationsPage() {
  const destinations = useOutletContext<Destination[]>();
  const [params, setParams] = useSearchParams();
  const resultsRef = useRef<HTMLHeadingElement>(null);

  const continent = params.get("continent");
  const country = params.get("country");
  const language = params.get("language");
  const cost = params.get("cost");
  const english = params.get("english");
  const filtered = destinations.filter(
    ({ location, teachingLanguages, costOfLiving, fictional }) =>
      (!continent || location.continent === continent) &&
      (!country || location.country === country) &&
      (!language || teachingLanguages.includes(language)) &&
      (!cost || costOfLiving.monthlyTotalEur <= Number(cost)) &&
      // The student gives their own level: keep the destinations that ask for that level or less.
      (!english || fictional.requirements.english.ielts <= Number(english)),
  );

  const continents = destinations.map(({ location }) => plain(location.continent));
  const countries = destinations.map(({ location }) => plain(location.country));
  const languages = destinations.flatMap((destination) => destination.teachingLanguages.map(plain));
  const englishLevels = destinations
    .map(({ fictional }) => fictional.requirements.english)
    .map((level): Option => [`${level.ielts}`, formatEnglish(level)]);

  return (
    <>
      <PageBand
        compact
        title="Destinations"
        lead="Find the universities you can apply to, and compare what it costs to live there."
      />
      <div className="page-width py-8">
        <search
          aria-label="Filters"
          className="grid gap-4 sm:grid-cols-2 sm:*:last:col-span-2 md:grid-cols-3 xl:grid-cols-6"
        >
          <Filter name="continent" label="Continent" options={continents} />
          <Filter name="country" label="Country" options={countries} />
          <Filter name="language" label="Taught in" options={languages} />
          <Filter name="cost" label="Monthly cost" options={costs} />
          <Filter name="english" label="Your English level" options={englishLevels} />
        </search>
        <div className="mt-8 mb-4 flex min-h-11 flex-wrap items-center justify-between gap-3">
          <div role="status">
            <h2 ref={resultsRef} tabIndex={-1} className="font-display text-heading-2">
              {`${filtered.length} of ${destinations.length} destinations`}
            </h2>
          </div>
          {params.size > 0 && (
            <Button
              variant="outline"
              onClick={() => {
                setParams({}, inPlace);
                // The button disappears: move the focus to the results.
                resultsRef.current?.focus();
              }}
            >
              Clear the filters
            </Button>
          )}
        </div>
        <DestinationMap destinations={filtered} />
        {filtered.length === 0 && (
          <p className="mt-4">
            No destination matches all your filters. Change one of them, or clear them all.
          </p>
        )}
        <ul className="mt-4 divide-y overflow-hidden rounded-xl bg-card">
          {filtered.map((destination) => (
            <DestinationRow key={destination.slug} {...destination} />
          ))}
        </ul>
      </div>
    </>
  );
}
