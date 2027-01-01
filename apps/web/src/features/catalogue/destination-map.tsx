import "maplibre-gl/dist/maplibre-gl.css";
import { Minus, Plus } from "lucide-react";
import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url";
import { type CSSProperties, type SyntheticEvent, useEffect, useRef, useState } from "react";
import { Map as MapLibre, type MapRef, Marker, useMap } from "react-map-gl/maplibre";
import { Link } from "react-router";
import { Button } from "../../components/ui/button.tsx";
import type { Destination } from "./destination.ts";

type Place = Pick<Destination, "slug" | "name" | "location">;

// The zoom buttons, the failure message and the attribution cover the top and bottom edges.
const fit = { padding: { top: 72, right: 32, bottom: 48, left: 32 }, maxZoom: 5, duration: 500 };

/** West, south, east and north of the destinations, or of the inhabited world without any. */
function boundsOf(destinations: Place[]): [number, number, number, number] {
  if (destinations.length === 0) return [-170, -50, 180, 65];
  const lngs = destinations.map(({ location }) => location.longitude);
  const lats = destinations.map(({ location }) => location.latitude);
  return [Math.min(...lngs), Math.min(...lats), Math.max(...lngs), Math.max(...lats)];
}

function Pin({ slug, name, location }: Place) {
  const { current: map } = useMap();
  /** Where the label goes. There is none before the pin is hovered or focused, and after Escape. */
  const [labelStyle, setLabelStyle] = useState<CSSProperties>();

  useEffect(() => {
    const hide = (event: KeyboardEvent) => event.key === "Escape" && setLabelStyle(undefined);
    document.addEventListener("keydown", hide);
    return () => document.removeEventListener("keydown", hide);
  }, []);

  function showLabel({ currentTarget }: SyntheticEvent) {
    if (!map) return;
    const pin = currentTarget.getBoundingClientRect();
    const view = map.getCanvas().getBoundingClientRect();
    // Both go from 0 to 1 while the whole pin is in view.
    let x = (pin.x - view.x) / (view.width - pin.width);
    let y = (pin.y - view.y) / (view.height - pin.height);
    // Only for the keyboard: a pin that moves under the pointer would miss the click.
    const hasKeyboardFocus = currentTarget.matches(":focus-visible");
    if (hasKeyboardFocus && (Math.min(x, y) < 0 || Math.max(x, y) > 1)) {
      map.jumpTo({ center: [location.longitude, location.latitude] });
      [x, y] = [0.5, 0.5];
    }
    // The label slides along its pin and opens towards the middle, so that no edge of the map cuts it.
    const side = y < 0.5 ? "top" : "bottom";
    setLabelStyle({ left: `${x * 100}%`, translate: `${x * -100}%`, [side]: "100%" });
  }

  return (
    <Marker
      longitude={location.longitude}
      latitude={location.latitude}
      className="rounded-full hover:z-4 focus-within:z-5"
    >
      <Link
        to={`/destinations/${slug}`}
        aria-label={`${name}, ${location.city}`}
        className="group relative block size-6 rounded-full border-2 border-card bg-primary ring-2 ring-ink"
        onMouseEnter={showLabel}
        onFocus={showLabel}
      >
        <span
          hidden={!labelStyle}
          style={labelStyle}
          className="absolute my-2 hidden w-max max-w-[min(16rem,80vw)] rounded-md bg-ink px-3 py-1.5 font-sans text-body-s text-on-ink group-hover:block group-focus-visible:block before:absolute before:-inset-2"
        >
          {name}, {location.city}
        </span>
      </Link>
    </Marker>
  );
}

function Pins({ destinations }: { destinations: Place[] }) {
  const { current: map } = useMap();
  const [bounds] = useState(() => boundsOf(destinations));
  // MapLibre jumps there instead of flying when the user prefers reduced motion.
  useEffect(() => void map?.fitBounds(bounds, fit), [map, bounds]);
  return destinations.map((place) => <Pin key={place.slug} {...place} />);
}

/** A world map with one link per destination. It can fail to load, so the page also needs the list. */
export function DestinationMap({ destinations }: { destinations: Place[] }) {
  const map = useRef<MapRef>(null);
  const [failure, setFailure] = useState<"background" | "map">();

  if (failure === "map") return <p role="alert">The map did not load. Use the list below.</p>;
  return (
    <section
      aria-label="Map of the destinations"
      className="relative isolate h-80 overflow-hidden rounded-xl border bg-card md:h-136 [&_.maplibregl-canvas]:-outline-offset-3 [&_.maplibregl-cooperative-gesture-screen]:bg-ink/80! [&_.maplibregl-ctrl-attrib]:bg-card! [&_.maplibregl-ctrl-attrib]:font-sans! [&_.maplibregl-ctrl-attrib_a]:underline!"
    >
      <div className="absolute top-2 left-2 z-3 mr-2 flex flex-wrap items-center gap-2 *:bg-card [&_button]:shrink-0">
        <Button asChild variant="outline" className="not-focus:sr-only">
          <a href="#after-map">Skip the map</a>
        </Button>
        <Button
          size="icon"
          variant="outline"
          aria-label="Zoom in"
          onClick={() => map.current?.zoomIn()}
        >
          <Plus />
        </Button>
        <Button
          size="icon"
          variant="outline"
          aria-label="Zoom out"
          onClick={() => map.current?.zoomOut()}
        >
          <Minus />
        </Button>
        <p role="status" className="rounded-md px-3 text-body-s">
          {failure && "The map did not load properly. Use the list below."}
        </p>
      </div>
      <MapLibre
        ref={map}
        initialViewState={{ bounds: boundsOf(destinations), fitBoundsOptions: fit }}
        mapStyle="https://tiles.openfreemap.org/styles/positron"
        workerUrl={workerUrl}
        locale={{ "Map.Title": "Map: arrow keys move it, plus and minus zoom" }}
        attributionControl={{ compact: false }}
        cooperativeGestures
        // Always flat and north up, also after a turn with two fingers.
        bearingSnap={180}
        maxPitch={0}
        // Moves the map without dragging it (WCAG 2.5.7).
        onClick={({ target, lngLat }) => target.easeTo({ center: lngLat })}
        // There is no target when WebGL or MapLibre itself is missing: then there is no map at all.
        onError={({ target }) => setFailure(target ? "background" : "map")}
        onSourceData={({ tile }) => tile && setFailure(undefined)}
      >
        {/* A new key for each new list: MapLibre adds new pins after the old ones, out of order. */}
        <Pins key={destinations.map(({ slug }) => slug).join()} destinations={destinations} />
      </MapLibre>
      <p id="after-map" tabIndex={-1} className="sr-only">
        End of the map
      </p>
    </section>
  );
}
