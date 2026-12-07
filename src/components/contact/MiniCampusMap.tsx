'use client';

import { useEffect, useRef } from 'react';
import L from 'leaflet';
import { PALEMBANG_LANDMARKS } from '@/lib/landmarks';

export default function MiniCampusMap() {
  const ref = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);

  useEffect(() => {
    if (!ref.current || mapRef.current) return;

    const map = L.map(ref.current, {
      center: [-2.9965, 104.7625],
      zoom: 12,
      scrollWheelZoom: false,
    });

    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    const icon = L.divIcon({
      html: `<div style="width:14px;height:14px;border-radius:9999px;background:#1557a0;border:2.5px solid #fff;box-shadow:0 2px 6px rgba(15,23,42,0.45);"></div>`,
      className: 'kost-pin-wrapper',
      iconSize: [14, 14],
      iconAnchor: [7, 7],
    });

    PALEMBANG_LANDMARKS.slice(0, 5).forEach((lm) => {
      L.marker([lm.lat, lm.lng], { icon })
        .addTo(map)
        .bindTooltip(lm.label, { direction: 'top' });
    });

    mapRef.current = map;

    const resizeTimer = window.setTimeout(() => {
      map.invalidateSize();
    }, 150);

    return () => {
      window.clearTimeout(resizeTimer);
      map.remove();
      mapRef.current = null;
    };
  }, []);

  return <div ref={ref} className="h-56 w-full overflow-hidden rounded-2xl border border-slate-200" />;
}
