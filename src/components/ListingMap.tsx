import { useEffect, useMemo, useRef, useState } from 'react';
import type { Map as MapLibreInstance, Marker } from 'maplibre-gl';
import { createRoot, type Root } from 'react-dom/client';
import 'maplibre-gl/dist/maplibre-gl.css';
import { listingAddress } from './listing-format';
import { MapMarker } from './MapMarker';
import type { ListingOrigin, RentalListing } from './listing-types';

export const OPENFREEMAP_STYLE = 'https://tiles.openfreemap.org/styles/liberty';
interface Entry {
  marker: Marker;
  root: Root;
}
export function ListingMap({
  listings,
  origin,
  selectedId,
  visible,
  onSelect,
}: {
  listings: RentalListing[];
  origin?: ListingOrigin;
  selectedId: string | null;
  visible: boolean;
  onSelect: (listing: RentalListing) => void;
}) {
  const located = useMemo(
    () => listings.filter((l) => l.latitude !== null && l.longitude !== null),
    [listings],
  );
  const container = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreInstance | null>(null);
  const markerClass = useRef<typeof import('maplibre-gl').Marker | null>(null);
  const markers = useRef(new Map<string, Entry>());
  const select = useRef(onSelect);
  const initialData = useRef({ origin, located: [] as RentalListing[] });
  const hasLocatedListings = located.length > 0;
  useEffect(() => {
    select.current = onSelect;
  }, [onSelect]);
  useEffect(() => {
    initialData.current = { origin, located };
  }, [origin, located]);
  const [wideScreen, setWideScreen] = useState(false);
  const [mapRevision, setMapRevision] = useState(0);
  const [mapFailed, setMapFailed] = useState(false);
  useEffect(() => {
    const query = window.matchMedia('(min-width: 900px)');
    const update = () => setWideScreen(query.matches);
    update();
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);
  const showMap = visible || wideScreen;

  useEffect(() => {
    if (!showMap || !container.current || mapRef.current) return;
    let disposed = false;
    let map: MapLibreInstance | undefined;
    let observer: ResizeObserver | undefined;
    const markerEntries = markers.current;
    void Promise.all([
      import('maplibre-gl'),
      import('maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'),
    ])
      .then(([maplibre, worker]) => {
        if (disposed || !container.current) return;
        maplibre.setWorkerUrl(worker.default);
        const { origin: mapOrigin, located: initialListings } = initialData.current;
        const first = initialListings[0];
        const center: [number, number] = mapOrigin
          ? [mapOrigin.longitude, mapOrigin.latitude]
          : first
            ? [first.longitude!, first.latitude!]
            : [-98.5795, 39.8283];
        map = new maplibre.Map({
          container: container.current,
          style: OPENFREEMAP_STYLE,
          center,
          zoom: mapOrigin || first ? 10 : 3.2,
          attributionControl: {},
          cooperativeGestures: true,
        });
        map.addControl(new maplibre.NavigationControl({ showCompass: false }), 'top-right');
        mapRef.current = map;
        markerClass.current = maplibre.Marker;
        observer = new ResizeObserver(() => map?.resize());
        observer.observe(container.current);
        setMapFailed(false);
        setMapRevision((revision) => revision + 1);
      })
      .catch(() => {
        if (!disposed) setMapFailed(true);
      });
    return () => {
      disposed = true;
      observer?.disconnect();
      for (const entry of markerEntries.values()) {
        entry.root.unmount();
        entry.marker.remove();
      }
      markerEntries.clear();
      map?.remove();
      mapRef.current = null;
      markerClass.current = null;
    };
  }, [showMap, hasLocatedListings]);

  useEffect(() => {
    const map = mapRef.current;
    const MarkerConstructor = markerClass.current;
    if (!map || !MarkerConstructor || !showMap) return;
    const ids = new Set(located.map((l) => l.id));
    for (const [id, entry] of markers.current)
      if (!ids.has(id)) {
        entry.root.unmount();
        entry.marker.remove();
        markers.current.delete(id);
      }
    for (const listing of located) {
      let entry = markers.current.get(listing.id);
      if (!entry) {
        const host = document.createElement('div');
        host.className = 'map-marker-host';
        const root = createRoot(host);
        const marker = new MarkerConstructor({ element: host, anchor: 'bottom' })
          .setLngLat([listing.longitude!, listing.latitude!])
          .addTo(map);
        entry = { marker, root };
        markers.current.set(listing.id, entry);
      } else entry.marker.setLngLat([listing.longitude!, listing.latitude!]);
      entry.root.render(
        <MapMarker
          price={listing.price}
          label={listingAddress(listing)}
          selected={selectedId === listing.id}
          onClick={() => select.current(listing)}
        />,
      );
    }
  }, [located, selectedId, showMap, mapRevision]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !showMap) return;
    const listing = located.find((l) => l.id === selectedId);
    if (listing?.latitude !== null && listing?.latitude !== undefined && listing.longitude !== null)
      map.easeTo({ center: [listing.longitude, listing.latitude], duration: 450 });
  }, [located, selectedId, showMap, mapRevision]);

  return (
    <section className="listing-map-panel" aria-label="Rental map">
      {located.length ? (
        <div
          ref={container}
          className="listing-map"
          role="region"
          aria-label="Map showing rental locations"
        />
      ) : (
        <div className="map-unavailable" role="status">
          <span aria-hidden="true">⌖</span>
          <h3>Map locations unavailable</h3>
          <p>RentCast did not return coordinates for these listings.</p>
        </div>
      )}
      {mapFailed && (
        <p className="map-load-error" role="status">
          Map tiles could not load. Try again later.
        </p>
      )}
      <p className="map-data-note">Map by OpenFreeMap · listing locations supplied by RentCast</p>
    </section>
  );
}
