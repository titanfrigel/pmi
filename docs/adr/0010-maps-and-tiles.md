---
status: accepted
date: 2026-12-07
packages: [maplibre-gl, react-map-gl, "@maplibre/maplibre-react-native"]
---

# Maps and map tiles

## Context and problem

Students browse destinations on an interactive world map where each destination is a point that opens its page (FR-16), with filters (FR-17), on web and mobile. Map points must be reachable with the keyboard (NFR-7), and an equivalent list view exists (FR-18). The mobile catalogue works offline (FR-27). There is no budget.

## Decision drivers

- Same map style and behaviour on web and mobile.
- Free tiles with no key or card, and terms that allow a public app and offline use.
- Keyboard-reachable markers on web.
- Package health.

## Considered options

| Option | Verdict |
|---|---|
| MapLibre on web (`maplibre-gl` via `react-map-gl`) and mobile (`@maplibre/maplibre-react-native`), OpenFreeMap tiles | Chosen: one style on both platforms; OpenFreeMap has no key and no request limits, attribution added by MapLibre, offline area downloads allowed up to 3,000 tiles and 50 MB |
| Leaflet on web, `react-native-maps` (Google Maps) on mobile | Rejected: OSM raster tiles forbid offline use; Google needs an API key and its Android free allowance is not clearly stated |
| MapTiler or Stadia Maps tiles | Rejected: free tiers capped (MapTiler 5k sessions per month, Stadia 200k credits per month) and restricted to non-commercial use |

Package health on 2026-12-07: `maplibre-gl` 6.21.0, ~12.3M weekly downloads; `react-map-gl` 8.1.3, ~3.8M; `@maplibre/maplibre-react-native` 11.5.2, ~482k; `leaflet` 1.9.4, ~12.7M; `react-native-maps` 1.29.11, ~2M.

## Decision outcome

Chosen: MapLibre on both platforms with the OpenFreeMap public instance. On web, destination markers are rendered as focusable buttons with accessible names, and the list view mirrors the map.

## Consequences

- `@maplibre/maplibre-react-native` contains native code: the mobile app uses an Expo development build, not Expo Go; documented in the README.
- OpenFreeMap offers no SLA; the list view keeps the catalogue usable if tiles fail.
- Offline map tiles, if added, must respect the 3,000 tiles / 50 MB limit and send a unique User-Agent.
- Attribution must stay visible on both platforms.

## Links

- [OpenFreeMap](https://openfreemap.org/)
- [MapLibre GL JS](https://maplibre.org/maplibre-gl-js/docs/)
- [MapLibre React Native](https://github.com/maplibre/maplibre-react-native)
- [react-map-gl](https://visgl.github.io/react-map-gl/)
- [OSM tile usage policy](https://operations.osmfoundation.org/policies/tiles/), [MapTiler pricing](https://www.maptiler.com/cloud/pricing/), [Stadia Maps pricing](https://stadiamaps.com/pricing/), [Google Maps Platform pricing](https://mapsplatform.google.com/pricing/)
