import { useCallback, useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet.markercluster';
import { Maximize2, WifiOff } from 'lucide-react';
import { FINANCIAL_MODEL_LABELS } from '../data/uwrRules';
import type { Facility, FacilityCategory } from '../types/facility';

export interface FacilityMapProps {
  facilities: Facility[];
  hoveredFacilityId: string | null;
  selectedFacilityId: string | null;
  isOnline?: boolean;
  onHover: (facilityId: string | null) => void;
  onSelect: (facility: Facility) => void;
}

const DEFAULT_CENTER: [number, number] = [51.095, 16.85];
const DEFAULT_ZOOM = 9;

function getPinColor(category: FacilityCategory): string {
  if (category === 'psychiatric_hospital') return '#0F2C4C'; // Deep Clinical Navy
  if (category === 'hospital_ward') return '#0D8A72'; // Clinical Emerald
  return '#1D5B9E'; // Steel Blue (CZP, Addiction, Hospice, Neuro, Clinics)
}

function createPinIcon(
  category: FacilityCategory,
  isHovered: boolean,
  isSelected: boolean,
): L.DivIcon {
  const color = getPinColor(category);
  const stateClass = isSelected
    ? 'kp-pin kp-pin--selected'
    : isHovered
      ? 'kp-pin kp-pin--hovered'
      : 'kp-pin';

  return L.divIcon({
    className: 'kp-pin-wrapper',
    html: `<div class="${stateClass}" style="--pin-color:${color};">
      <svg width="28" height="36" viewBox="0 0 28 36" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <path d="M14 1.5C7.1 1.5 1.5 7 1.5 13.8C1.5 22.3 10.7 30.2 13.3 33.6C13.7 34.1 14.3 34.1 14.7 33.6C17.3 30.2 26.5 22.3 26.5 13.8C26.5 7 20.9 1.5 14 1.5Z" fill="${color}" stroke="#FFFFFF" stroke-width="2"/>
        <circle cx="14" cy="13.5" r="4.5" fill="#FFFFFF"/>
      </svg>
    </div>`,
    iconSize: [28, 36],
    iconAnchor: [14, 35],
    popupAnchor: [0, -32],
  });
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function buildPopupHtml(facility: Facility): string {
  const location = facility.is_wroclaw
    ? `Wrocław${facility.district ? ` · ${facility.district}` : ''}`
    : `${facility.city} · ${facility.distance_from_wroclaw_km} km`;

  const financialLabel =
    facility.financial_model === 'student_pays' &&
    facility.fee_amount_pln !== null &&
    facility.fee_amount_pln > 0
      ? `Odpłatne · ${facility.fee_amount_pln.toLocaleString('pl-PL')} zł`
      : FINANCIAL_MODEL_LABELS[facility.financial_model];

  const badgeBg =
    facility.financial_model === 'free'
      ? '#e6f5f1'
      : facility.financial_model === 'student_pays'
        ? '#fff1f2'
        : facility.financial_model === 'employer_pays'
          ? '#eff6ff'
          : '#f1f5f9';
  const badgeColor =
    facility.financial_model === 'free'
      ? '#096b58'
      : facility.financial_model === 'student_pays'
        ? '#9f1239'
        : facility.financial_model === 'employer_pays'
          ? '#1e40af'
          : '#334155';

  return `
    <div class="kp-popup-card">
      <div class="kp-popup-org">${escapeHtml(facility.name)}</div>
      <div class="kp-popup-dept">${escapeHtml(facility.department_name)}</div>
      <div class="kp-popup-meta">
        <span>${escapeHtml(location)}</span>
        <span class="kp-popup-badge" style="background:${badgeBg};color:${badgeColor};">${escapeHtml(financialLabel)}</span>
      </div>
      <button type="button" class="kp-popup-btn" data-kp-open-id="${escapeHtml(facility.id)}">
        Zobacz szczegóły
      </button>
    </div>
  `;
}

export function FacilityMap({
  facilities,
  hoveredFacilityId,
  selectedFacilityId,
  isOnline = true,
  onHover,
  onSelect,
}: FacilityMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const clusterGroupRef = useRef<L.MarkerClusterGroup | null>(null);
  const markersByIdRef = useRef<Map<string, { marker: L.Marker; facility: Facility }>>(
    new Map(),
  );
  const highlightedClusterElRef = useRef<HTMLElement | null>(null);
  const prevActiveIdsRef = useRef<{ hovered: string | null; selected: string | null }>({
    hovered: null,
    selected: null,
  });

  // Stable refs for callbacks so Leaflet handlers never go stale
  const onHoverRef = useRef(onHover);
  const onSelectRef = useRef(onSelect);
  onHoverRef.current = onHover;
  onSelectRef.current = onSelect;

  const fitToFacilities = useCallback(() => {
    const map = mapRef.current;
    if (!map) return;
    if (facilities.length === 0) {
      map.setView(DEFAULT_CENTER, DEFAULT_ZOOM, { animate: true });
      return;
    }
    if (facilities.length === 1) {
      const f = facilities[0];
      map.setView([f.coordinates.lat, f.coordinates.lng], 14, { animate: true });
      return;
    }
    const bounds = L.latLngBounds(
      facilities.map((f) => [f.coordinates.lat, f.coordinates.lng] as [number, number]),
    );
    map.fitBounds(bounds, { padding: [36, 36], maxZoom: 13, animate: true });
  }, [facilities]);

  // Initialize Leaflet map + CartoDB Voyager tiles + ResizeObserver once
  useEffect(() => {
    const container = containerRef.current;
    if (!container || mapRef.current) return;

    const map = L.map(container, {
      center: DEFAULT_CENTER,
      zoom: DEFAULT_ZOOM,
      zoomControl: true,
      scrollWheelZoom: true,
    });

    L.tileLayer(
      'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png',
      {
        subdomains: 'abcd',
        maxZoom: 19,
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions" target="_blank" rel="noopener noreferrer">CARTO</a>',
      },
    ).addTo(map);

    const clusterGroup = L.markerClusterGroup({
      showCoverageOnHover: false,
      maxClusterRadius: 42,
      spiderfyOnMaxZoom: true,
      iconCreateFunction(cluster) {
        const count = cluster.getChildCount();
        const size = count >= 25 ? 42 : count >= 10 ? 38 : 34;
        return L.divIcon({
          html: `<div style="width:${size}px;height:${size}px;line-height:${size - 4}px;text-align:center;">${count}</div>`,
          className: 'marker-cluster-clinical',
          iconSize: L.point(size, size),
        });
      },
    });
    map.addLayer(clusterGroup);

    mapRef.current = map;
    clusterGroupRef.current = clusterGroup;

    // Handle responsive layout toggles (Split <-> Map <-> List / mobile toggle)
    let rafId: number | null = null;
    const scheduleInvalidate = () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        map.invalidateSize({ animate: false });
      });
    };

    const observer =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => scheduleInvalidate())
        : null;
    observer?.observe(container);
    scheduleInvalidate();

    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      observer?.disconnect();
      clusterGroup.clearLayers();
      map.remove();
      mapRef.current = null;
      clusterGroupRef.current = null;
      markersByIdRef.current.clear();
    };
  }, []);

  // Rebuild markers when filtered facilities list changes
  useEffect(() => {
    const map = mapRef.current;
    const clusterGroup = clusterGroupRef.current;
    if (!map || !clusterGroup) return;

    clusterGroup.clearLayers();
    markersByIdRef.current.clear();
    if (highlightedClusterElRef.current) {
      highlightedClusterElRef.current.classList.remove('kp-cluster--highlighted');
      highlightedClusterElRef.current = null;
    }

    const newMarkers: L.Marker[] = [];

    for (const facility of facilities) {
      const marker = L.marker(
        [facility.coordinates.lat, facility.coordinates.lng],
        {
          icon: createPinIcon(
            facility.category,
            facility.id === hoveredFacilityId,
            facility.id === selectedFacilityId,
          ),
          title: `${facility.name} — ${facility.department_name}`,
        },
      );

      marker.bindPopup(buildPopupHtml(facility), {
        className: 'kp-leaflet-popup',
        maxWidth: 280,
        minWidth: 220,
      });

      marker.on('mouseover', () => onHoverRef.current(facility.id));
      marker.on('mouseout', () => onHoverRef.current(null));

      marker.on('popupopen', (e) => {
        const popupEl = e.popup.getElement();
        const escapedId =
          typeof CSS !== 'undefined' && typeof CSS.escape === 'function'
            ? CSS.escape(facility.id)
            : facility.id.replace(/"/g, '\\"');
        const btn = popupEl?.querySelector<HTMLButtonElement>(
          `[data-kp-open-id="${escapedId}"]`,
        );
        if (btn) {
          btn.onclick = (ev) => {
            ev.preventDefault();
            onSelectRef.current(facility);
          };
        }
      });

      markersByIdRef.current.set(facility.id, { marker, facility });
      newMarkers.push(marker);
    }

    if (newMarkers.length > 0) {
      clusterGroup.addLayers(newMarkers);
      if (newMarkers.length === 1) {
        const only = facilities[0];
        map.setView([only.coordinates.lat, only.coordinates.lng], 13, {
          animate: false,
        });
      } else {
        const bounds = L.latLngBounds(
          facilities.map((f) => [f.coordinates.lat, f.coordinates.lng] as [number, number]),
        );
        map.fitBounds(bounds, { padding: [32, 32], maxZoom: 13, animate: false });
      }
    } else {
      map.setView(DEFAULT_CENTER, DEFAULT_ZOOM, { animate: false });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [facilities]);

  // O(1) Hover & Selection sync without jarring map jumps or cluster rebuilds
  useEffect(() => {
    const clusterGroup = clusterGroupRef.current;
    if (!clusterGroup) return;

    // Clear previous highlighted cluster if any
    if (highlightedClusterElRef.current) {
      highlightedClusterElRef.current.classList.remove('kp-cluster--highlighted');
      highlightedClusterElRef.current = null;
    }

    const idsToRefresh = new Set<string>();
    if (prevActiveIdsRef.current.hovered) idsToRefresh.add(prevActiveIdsRef.current.hovered);
    if (prevActiveIdsRef.current.selected) idsToRefresh.add(prevActiveIdsRef.current.selected);
    if (hoveredFacilityId) idsToRefresh.add(hoveredFacilityId);
    if (selectedFacilityId) idsToRefresh.add(selectedFacilityId);

    for (const id of idsToRefresh) {
      const entry = markersByIdRef.current.get(id);
      if (!entry) continue;
      const isHovered = id === hoveredFacilityId;
      const isSelected = id === selectedFacilityId;
      entry.marker.setIcon(
        createPinIcon(entry.facility.category, isHovered, isSelected),
      );
      entry.marker.setZIndexOffset(isSelected ? 1100 : isHovered ? 1000 : 0);
    }

    // If hovered marker is currently inside a cluster, subtly highlight the parent cluster
    const activeId = hoveredFacilityId ?? selectedFacilityId;
    if (activeId) {
      const entry = markersByIdRef.current.get(activeId);
      if (entry) {
        const visibleParent = clusterGroup.getVisibleParent(entry.marker);
        if (visibleParent && visibleParent !== entry.marker) {
          const clusterEl = (visibleParent as L.Marker).getElement();
          if (clusterEl) {
            clusterEl.classList.add('kp-cluster--highlighted');
            highlightedClusterElRef.current = clusterEl;
          }
        }
      }
    }

    prevActiveIdsRef.current = {
      hovered: hoveredFacilityId,
      selected: selectedFacilityId,
    };
  }, [hoveredFacilityId, selectedFacilityId]);

  return (
    <div className="relative h-full min-h-[420px] w-full overflow-hidden rounded-xl border border-border-subtle bg-slate-100 shadow-2xs">
      <div
        ref={containerRef}
        className="h-full w-full"
        aria-label="Interaktywna mapa placówek praktyk na Dolnym Śląsku"
      />

      {/* Fit bounds button */}
      <button
        type="button"
        onClick={fitToFacilities}
        className="absolute right-3 top-3 z-[400] inline-flex items-center gap-1.5 rounded-lg border border-border-subtle bg-white/95 px-2.5 py-1.5 text-xs font-semibold text-navy-900 shadow-sm backdrop-blur-xs transition-colors hover:bg-navy-50"
      >
        <Maximize2 className="h-3.5 w-3.5 text-emerald-clinical" aria-hidden="true" />
        Dopasuj widok
      </button>

      {/* Offline notice overlay */}
      {!isOnline && (
        <div
          role="status"
          className="absolute left-12 top-3 z-[400] inline-flex items-center gap-1.5 rounded-lg border border-amber-clinical/40 bg-amber-clinical-soft/95 px-2.5 py-1.5 text-[11px] font-semibold text-amber-950 shadow-xs"
        >
          <WifiOff className="h-3.5 w-3.5 shrink-0 text-amber-clinical" aria-hidden="true" />
          <span>Tryb offline — kafelki mapy wymagają sieci</span>
        </div>
      )}

      {/* Compact legend overlay */}
      <div className="pointer-events-auto absolute bottom-3 left-3 z-[400] rounded-lg border border-border-subtle bg-white/95 px-3 py-2 text-[11px] text-slate-700 shadow-sm backdrop-blur-xs">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="inline-flex items-center gap-1.5 font-semibold">
            <span
              className="h-2.5 w-2.5 rounded-full bg-navy-900"
              aria-hidden="true"
            />
            Psychiatria
          </span>
          <span className="inline-flex items-center gap-1.5 font-semibold">
            <span
              className="h-2.5 w-2.5 rounded-full bg-emerald-clinical"
              aria-hidden="true"
            />
            Oddział szpitalny
          </span>
          <span className="inline-flex items-center gap-1.5 font-semibold">
            <span
              className="h-2.5 w-2.5 rounded-full bg-[#1D5B9E]"
              aria-hidden="true"
            />
            CZP i ośrodki
          </span>
        </div>
      </div>
    </div>
  );
}
