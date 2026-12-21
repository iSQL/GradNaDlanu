import { useEffect, useMemo, useState } from 'react';
import { MapContainer, Marker, TileLayer, Tooltip, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import type { BirackoMesto } from '../lib/predsednicki2026';

// Leaflet za /predsednicki2026 — lazy-importovan sa stranice da lista ostane
// bez Leaflet-a u glavnom chunk-u (isti obrazac kao ProblemsMap/BiseriMap).
//
// Grupisanje pinova (bez markercluster zavisnosti):
//  • zoom < VILLAGE_ZOOM → jedan krug po naselju sa brojem BM-ova (bliska sela
//    koja bi se preklopila spajaju se u jedan krug); klik zumira na grupu;
//  • zoom ≥ VILLAGE_ZOOM → pinovi po lokaciji, a oni koji bi se na ekranu
//    preklopili (bliže od MERGE_PX) spajaju se u jedan; klik na takvu grupu
//    zumira dok se ne razdvoje.

const VILLAGE_ZOOM = 13;
const MERGE_PX = 38;
const VILLAGE_MERGE_PX = 46;

interface Cluster {
  key: string;
  lat: number;
  lng: number;
  mesta: BirackoMesto[];
  /** Imena naselja kad je grupa po naselju (mali zoom). */
  naselja?: string[];
}

interface Seed {
  mesta: BirackoMesto[];
  naselja?: string[];
  lat: number;
  lng: number;
}

function centroid(mesta: BirackoMesto[]): [number, number] {
  const lat = mesta.reduce((s, m) => s + m.lat, 0) / mesta.length;
  const lng = mesta.reduce((s, m) => s + m.lng, 0) / mesta.length;
  return [lat, lng];
}

/** Pohlepno spajanje stavki koje bi se na ekranu preklopile (na datom zoomu). */
function mergeByScreen(map: L.Map, zoom: number, seeds: Seed[], px: number, prefix: string): Cluster[] {
  const acc: { mesta: BirackoMesto[]; naselja?: string[]; p: L.Point; w: number }[] = [];
  const sorted = seeds.slice().sort((a, b) => a.mesta[0].broj - b.mesta[0].broj);
  for (const s of sorted) {
    const p = map.project([s.lat, s.lng], zoom);
    const hit = acc.find((c) => c.p.distanceTo(p) < px);
    const w = s.mesta.length;
    if (hit) {
      // Težište (ponderisano brojem BM-ova) da grupa stoji između članova.
      hit.p = L.point((hit.p.x * hit.w + p.x * w) / (hit.w + w), (hit.p.y * hit.w + p.y * w) / (hit.w + w));
      hit.w += w;
      hit.mesta.push(...s.mesta);
      if (s.naselja) hit.naselja = [...(hit.naselja ?? []), ...s.naselja];
    } else acc.push({ mesta: [...s.mesta], naselja: s.naselja ? [...s.naselja] : undefined, p, w });
  }
  return acc.map((c) => {
    const ll = map.unproject(c.p, zoom);
    const mesta = c.mesta.slice().sort((a, b) => a.broj - b.broj);
    return { key: `${prefix}:${mesta.map((m) => m.broj).join('-')}`, lat: ll.lat, lng: ll.lng, mesta, naselja: c.naselja };
  });
}

function villageClusters(map: L.Map, zoom: number, mesta: BirackoMesto[]): Cluster[] {
  const groups = new Map<string, BirackoMesto[]>();
  for (const m of mesta) groups.set(m.naselje, [...(groups.get(m.naselje) ?? []), m]);
  const seeds: Seed[] = [...groups.entries()].map(([naselje, ms]) => {
    const [lat, lng] = centroid(ms);
    return { mesta: ms, naselja: [naselje], lat, lng };
  });
  return mergeByScreen(map, zoom, seeds, VILLAGE_MERGE_PX, 'v');
}

function pointClusters(map: L.Map, zoom: number, mesta: BirackoMesto[]): Cluster[] {
  return mergeByScreen(map, zoom, mesta.map((m) => ({ mesta: [m], lat: m.lat, lng: m.lng })), MERGE_PX, 'p');
}

function numbersLabel(mesta: BirackoMesto[]): string {
  return mesta.map((m) => m.broj).join(' · ');
}

function pinIcon(c: Cluster, selected: boolean): L.DivIcon {
  if (c.naselja) {
    // Kompaktan krug sa brojem BM-ova; imena sela daje sloj sa nazivima mesta.
    const n = c.mesta.length;
    const size = n >= 5 ? 44 : n >= 3 ? 38 : 32;
    return L.divIcon({
      className: 'leaflet-pin-icon',
      html: `<div class="bo-cluster ${selected ? 'is-selected' : ''}" style="width:${size}px;height:${size}px">${n}</div>`,
      iconSize: [size, size],
      iconAnchor: [size / 2, size / 2],
    });
  }
  const approx = c.mesta.every((m) => m.preciznost === 'priblizno');
  const label = numbersLabel(c.mesta);
  const w = Math.max(30, 14 + label.length * 8);
  const cls = ['bo-pin', selected ? 'is-selected' : '', approx ? 'is-approx' : '', c.mesta.length > 1 ? 'is-multi' : ''].join(' ');
  return L.divIcon({
    className: 'leaflet-pin-icon',
    html: `<div class="${cls}" style="min-width:${w}px"><span>${label}</span></div>`,
    iconSize: [w, 30],
    iconAnchor: [w / 2, 36],
  });
}

function ZoomBottomRight() {
  const map = useMap();
  useEffect(() => {
    const ctrl = L.control.zoom({ position: 'bottomright' });
    ctrl.addTo(map);
    return () => {
      ctrl.remove();
    };
  }, [map]);
  return null;
}

/** Uklapa prikaz u vidljiva mesta; kad je jedno izabrano, leti do njega. */
function FitView({ mesta, selected }: { mesta: BirackoMesto[]; selected: BirackoMesto | null }) {
  const map = useMap();
  const boundsKey = mesta.map((m) => m.broj).join('|');
  useEffect(() => {
    if (selected || mesta.length === 0) return;
    if (mesta.length === 1) {
      map.flyTo([mesta[0].lat, mesta[0].lng], 16, { duration: 0.6 });
      return;
    }
    const b = L.latLngBounds(mesta.map((m) => [m.lat, m.lng] as [number, number]));
    map.flyToBounds(b, { padding: [50, 50], duration: 0.6, maxZoom: 16 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [boundsKey, selected, map]);
  useEffect(() => {
    if (!selected) return;
    map.flyTo([selected.lat, selected.lng], Math.max(map.getZoom(), 17), { duration: 0.6 });
  }, [selected, map]);
  return null;
}

function Pins({
  mesta,
  selected,
  onSelect,
}: {
  mesta: BirackoMesto[];
  selected: BirackoMesto | null;
  onSelect: (m: BirackoMesto) => void;
}) {
  const map = useMap();
  const [zoom, setZoom] = useState(() => map.getZoom());
  useMapEvents({ zoomend: () => setZoom(map.getZoom()) });

  const clusters = useMemo(
    () => (zoom < VILLAGE_ZOOM ? villageClusters(map, zoom, mesta) : pointClusters(map, zoom, mesta)),
    [mesta, zoom, map],
  );

  const onClusterClick = (c: Cluster) => {
    const sameSpot = c.mesta.every(
      (m) => Math.abs(m.lat - c.mesta[0].lat) < 1e-5 && Math.abs(m.lng - c.mesta[0].lng) < 1e-5,
    );
    if (c.mesta.length === 1 || sameSpot) {
      onSelect(c.mesta[0]);
      return;
    }
    const b = L.latLngBounds(c.mesta.map((m) => [m.lat, m.lng] as [number, number]));
    // Za grupu po naselju — uklopi naselje; za preklopljene pinove — zumiraj
    // bar dva nivoa da se razdvoje.
    const target = Math.max(map.getBoundsZoom(b, false, L.point(80, 80)), zoom + (c.naselja ? 1 : 2));
    map.flyTo(b.getCenter(), Math.min(target, 18), { duration: 0.6 });
  };

  return (
    <>
      {clusters.map((c) => {
        const isSel = !!selected && c.mesta.some((m) => m.broj === selected.broj);
        return (
          <Marker
            key={c.key}
            position={[c.lat, c.lng]}
            icon={pinIcon(c, isSel)}
            zIndexOffset={isSel ? 1000 : 0}
            eventHandlers={{ click: () => onClusterClick(c) }}
            riseOnHover
          >
            <Tooltip direction="top" offset={[0, c.naselja ? -22 : -34]}>
              {c.naselja && <div className="bo-tip-title">{c.naselja.join(', ')}</div>}
              {c.mesta.map((m) => (
                <div key={m.broj}>
                  <strong>BM {m.broj}</strong> – {m.naziv}
                  {!c.naselja && <span className="bo-tip-addr"> · {m.adresa}</span>}
                </div>
              ))}
              {c.mesta.length > 1 && <div className="bo-tip-addr">Kliknite da uvećate.</div>}
              {c.mesta.length === 1 && c.mesta[0].preciznost === 'priblizno' && (
                <div className="bo-tip-addr">Lokacija je približna.</div>
              )}
            </Tooltip>
          </Marker>
        );
      })}
    </>
  );
}

export function BirackaMestaMap({
  mesta,
  selected,
  onSelect,
}: {
  mesta: BirackoMesto[];
  selected: BirackoMesto | null;
  onSelect: (m: BirackoMesto) => void;
}) {
  return (
    <MapContainer
      center={[44.39, 21.235]}
      zoom={11}
      zoomControl={false}
      scrollWheelZoom={false}
      className="leaflet-canvas"
    >
      <TileLayer
        url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
        attribution="Tiles © Esri — Source: Esri, Maxar, Earthstar Geographics, and the GIS User Community"
        maxZoom={19}
      />
      <TileLayer
        url="https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}"
        maxZoom={19}
        opacity={0.9}
      />
      <ZoomBottomRight />
      <FitView mesta={mesta} selected={selected} />
      <Pins mesta={mesta} selected={selected} onSelect={onSelect} />
    </MapContainer>
  );
}
