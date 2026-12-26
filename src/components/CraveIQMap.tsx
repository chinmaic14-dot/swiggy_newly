import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import { GeoLocationState, RadiusOption, Restaurant } from '../types';
import { applyOffsetCoords, formatDistance, calculateDistanceKm } from '../services/locationService';

interface CraveIQMapProps {
  location: GeoLocationState;
  radius: RadiusOption;
  restaurants: Restaurant[];
  selectedRestaurantId: string | null;
  topRestaurantIds: string[];
  theme: 'dark' | 'light';
  onSelectRestaurant: (restaurantId: string) => void;
  metricLabelByRestId: Record<string, string>;
}

const ZOOM_BY_RADIUS: Record<RadiusOption, number> = {
  100: 17,
  500: 16,
  1000: 15,
  3000: 13,
  5000: 12,
};

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export const CraveIQMap: React.FC<CraveIQMapProps> = ({
  location,
  radius,
  restaurants,
  selectedRestaurantId,
  topRestaurantIds,
  theme,
  onSelectRestaurant,
  metricLabelByRestId,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const baseLayersRef = useRef<L.Layer[]>([]);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);
  const lastViewKeyRef = useRef<string>('');
  const markerByIdRef = useRef<Record<string, L.Marker>>({});

  // Initialize Leaflet map once + keep sized properly via ResizeObserver
  useEffect(() => {
    const el = containerRef.current;
    if (!el || mapRef.current) return;

    const map = L.map(el, {
      center: [location.lat, location.lng],
      zoom: ZOOM_BY_RADIUS[radius],
      zoomControl: true,
      scrollWheelZoom: true,
    });

    const layerGroup = L.layerGroup().addTo(map);
    mapRef.current = map;
    layerGroupRef.current = layerGroup;

    const invalidate = () => {
      try {
        map.invalidateSize({ animate: false });
      } catch {
        // Ignore if unmounted
      }
    };
    const rafId = requestAnimationFrame(invalidate);
    const t1 = window.setTimeout(invalidate, 180);

    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(invalidate);
      observer.observe(el);
    }

    return () => {
      cancelAnimationFrame(rafId);
      window.clearTimeout(t1);
      observer?.disconnect();
      map.remove();
      mapRef.current = null;
      baseLayersRef.current = [];
      layerGroupRef.current = null;
      lastViewKeyRef.current = '';
      markerByIdRef.current = {};
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Native Esri ArcGIS public map tiles (no API key, no watermark, never blocked).
  // Built-in cartographic grid sits behind the tile pane for instant clean fallback while loading.
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    baseLayersRef.current.forEach((l) => map.removeLayer(l));
    baseLayersRef.current = [];

    if (theme === 'dark') {
      const darkBase = L.tileLayer(
        'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}',
        {
          attribution: 'Map data &copy; Esri',
          maxNativeZoom: 16,
          maxZoom: 19,
        }
      ).addTo(map);

      const darkLabels = L.tileLayer(
        'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}',
        {
          maxNativeZoom: 16,
          maxZoom: 19,
        }
      ).addTo(map);

      baseLayersRef.current = [darkBase, darkLabels];
    } else {
      const street = L.tileLayer(
        'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}',
        {
          attribution: 'Map data &copy; Esri',
          maxNativeZoom: 17,
          maxZoom: 19,
        }
      ).addTo(map);

      baseLayersRef.current = [street];
    }
  }, [theme]);

  // Update center (only when location/radius changes), dotted radius circle, user marker, and restaurant markers
  useEffect(() => {
    const map = mapRef.current;
    const layer = layerGroupRef.current;
    if (!map || !layer) return;

    layer.clearLayers();
    markerByIdRef.current = {};

    const viewKey = `${location.lat.toFixed(5)}:${location.lng.toFixed(5)}:${radius}`;
    if (lastViewKeyRef.current !== viewKey) {
      map.setView([location.lat, location.lng], ZOOM_BY_RADIUS[radius], {
        animate: lastViewKeyRef.current !== '',
      });
      lastViewKeyRef.current = viewKey;
    }

    // Real dotted geographical search boundary circle
    L.circle([location.lat, location.lng], {
      radius,
      color: theme === 'dark' ? '#E86A50' : '#D4573D',
      weight: 2,
      dashArray: '6 8',
      fillColor: '#E86A50',
      fillOpacity: theme === 'dark' ? 0.09 : 0.07,
    }).addTo(layer);

    // User live GPS marker
    const userIcon = L.divIcon({
      className: 'truffista-user-pin',
      html: `<div style="position:relative;width:20px;height:20px;display:flex;align-items:center;justify-content:center;">
        <span class="gps-pulse" style="position:absolute;inset:-4px;border-radius:9999px;background:rgba(79,178,134,0.45);"></span>
        <span style="width:12px;height:12px;border-radius:9999px;background:#4FB286;border:2.5px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,0.4);"></span>
      </div>`,
      iconSize: [20, 20],
      iconAnchor: [10, 10],
    });

    const safeLocality = escapeHtml(location.locality);
    const safeCity = escapeHtml(location.city || '');
    const pinSubtitle =
      location.source === 'gps' && location.permission === 'granted'
        ? `Live GPS${location.accuracy ? ` · ±${location.accuracy}m` : ''}`
        : location.source === 'manual'
        ? 'Selected neighborhood'
        : 'Approximate city pin';

    L.marker([location.lat, location.lng], { icon: userIcon })
      .addTo(layer)
      .bindPopup(
        `<div style="padding:10px 12px;font-size:12px;">
          <div style="font-weight:700;margin-bottom:2px;">Your Location</div>
          <div style="opacity:0.8;">${safeLocality}${safeCity ? `, ${safeCity}` : ''}</div>
          <div style="opacity:0.65;font-size:11px;margin-top:2px;">${pinSubtitle} · ${location.lat.toFixed(4)}, ${location.lng.toFixed(4)}</div>
        </div>`
      );

    // Plot restaurants
    restaurants.forEach((rest) => {
      const coords = applyOffsetCoords(location.lat, location.lng, rest.offsetLatKm, rest.offsetLngKm);
      const distKm = calculateDistanceKm(location.lat, location.lng, coords.lat, coords.lng);
      const inRadius = distKm * 1000 <= radius;
      const isTop = topRestaurantIds.includes(rest.id);
      const isSelected = selectedRestaurantId === rest.id;
      const metricText = escapeHtml(metricLabelByRestId[rest.id] || `${rest.activity.ordersToday} orders today`);

      const bg = isTop ? '#E5A93C' : isSelected ? '#E86A50' : inRadius ? '#1A1A1D' : '#6B7280';
      const border = isTop || isSelected ? '#FFFFFF' : theme === 'dark' ? '#F5F2EB' : '#FFFFFF';
      const size = isTop || isSelected ? 34 : 26;
      const label = isTop ? '#1' : escapeHtml(rest.name.slice(0, 1));

      const icon = L.divIcon({
        className: 'truffista-rest-pin',
        html: `<div style="width:${size}px;height:${size}px;border-radius:9999px;background:${bg};color:${
          isTop ? '#121214' : '#FFFFFF'
        };border:2px solid ${border};display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:700;box-shadow:0 4px 12px rgba(0,0,0,0.38);opacity:${
          inRadius ? 1 : 0.55
        };">
          ${label}
        </div>`,
        iconSize: [size, size],
        iconAnchor: [size / 2, size / 2],
      });

      const marker = L.marker([coords.lat, coords.lng], { icon }).addTo(layer);
      marker.on('click', () => onSelectRestaurant(rest.id));
      marker.bindPopup(
        `<div style="padding:12px 14px;font-size:12px;line-height:1.4;">
          <div style="font-size:10px;text-transform:uppercase;letter-spacing:0.05em;opacity:0.65;">${escapeHtml(rest.cuisine)} · ${formatDistance(distKm)}</div>
          <div style="font-weight:700;font-size:13px;margin:2px 0;">${escapeHtml(rest.name)}</div>
          <div style="color:${isTop ? '#E5A93C' : '#E86A50'};font-weight:600;margin-top:4px;">${isTop ? '#1 Bestseller · ' : ''}${metricText}</div>
          <div style="opacity:0.7;font-size:11px;margin-top:2px;">Rating ${rest.rating.toFixed(1)} · ${escapeHtml(rest.deliveryMinutes)}</div>
        </div>`
      );
      markerByIdRef.current[rest.id] = marker;
    });
  }, [
    location,
    radius,
    restaurants,
    selectedRestaurantId,
    topRestaurantIds,
    theme,
    onSelectRestaurant,
    metricLabelByRestId,
  ]);

  return (
    <div className="relative w-full h-full min-h-[440px] rounded-xl overflow-hidden border border-[#EAE5DC] dark:border-[#F5F2EB]/12">
      <div
        ref={containerRef}
        className="w-full h-full min-h-[440px]"
        aria-label="Interactive CraveIQ neighborhood map"
      />
      {/* Compact Presentation Map Legend */}
      <div className="pointer-events-none absolute bottom-3 left-3 z-[400] flex flex-wrap items-center gap-3 px-3 py-2 rounded-lg bg-[#FFFFFF]/92 dark:bg-[#1C1C20]/92 backdrop-blur-sm border border-[#EAE5DC] dark:border-[#F5F2EB]/14 text-[11px] text-[#1A1A1D] dark:text-[#F5F2EB] shadow-sm">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-[#4FB286] border border-white" />
          You
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-[#E5A93C]" />
          #1 Bestseller
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-[#E86A50]" />
          Selected
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 border-t-2 border-dashed border-[#E86A50]" />
          {radius >= 1000 ? `${radius / 1000} km` : `${radius} m`} boundary
        </span>
      </div>
    </div>
  );
};
