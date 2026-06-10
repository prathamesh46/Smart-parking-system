import React, { useEffect, useRef, useState } from 'react';
import { MapPin, Navigation, Compass, ExternalLink, Zap } from 'lucide-react';

export default function GeoParkingMap({ 
  mode = 'explore', // 'explore', 'picker', 'route'
  slots = [],
  onSelectSlot,
  selectedSlot,
  initialLat = 37.7749, // Default to San Francisco center coordinates
  initialLng = -122.4194,
  onLocationSelected, // callback for picker mode: (address, lat, lng)
  routeStartLat = 37.7850, // mock starting driver position
  routeStartLng = -122.4050,
  routeEndLat,
  routeEndLng
}) {
  const mapContainerRef = useRef(null);
  const mapRef = useRef(null);
  const markersRef = useRef({});
  const pickerMarkerRef = useRef(null);
  const routeLineRef = useRef(null);
  const startMarkerRef = useRef(null);
  const endMarkerRef = useRef(null);

  const [leafletLoaded, setLeafletLoaded] = useState(false);
  const [addressLookupLoading, setAddressLookupLoading] = useState(false);

  // Load Leaflet dynamically via CDN
  useEffect(() => {
    if (window.L) {
      setLeafletLoaded(true);
      return;
    }

    const cssLink = document.createElement('link');
    cssLink.rel = 'stylesheet';
    cssLink.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
    cssLink.id = 'leaflet-css';
    document.head.appendChild(cssLink);

    const script = document.createElement('script');
    script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
    script.id = 'leaflet-js';
    script.async = true;
    script.onload = () => {
      setLeafletLoaded(true);
    };
    document.body.appendChild(script);

    return () => {
      // Keep css/scripts loaded to prevent repeat fetches, but cleanup happens in next effect
    };
  }, []);

  // Initialize Map
  useEffect(() => {
    if (!leafletLoaded || !mapContainerRef.current) return;

    // Safety check: destroy existing map if initialized
    if (mapRef.current) {
      mapRef.current.remove();
      mapRef.current = null;
    }

    const L = window.L;

    // Setup map center based on mode
    let centerLat = initialLat;
    let centerLng = initialLng;

    if (mode === 'route') {
      centerLat = (routeStartLat + (routeEndLat || initialLat)) / 2;
      centerLng = (routeStartLng + (routeEndLng || initialLng)) / 2;
    } else if (mode === 'explore' && slots.length > 0) {
      const slotsWithCoords = slots.filter(s => s.lat && s.lng);
      if (slotsWithCoords.length > 0) {
        centerLat = slotsWithCoords[0].lat;
        centerLng = slotsWithCoords[0].lng;
      }
    }

    const map = L.map(mapContainerRef.current, {
      zoomControl: true,
      scrollWheelZoom: true
    }).setView([centerLat, centerLng], mode === 'route' ? 14 : 13);

    // Apply dark neon theme tiles to match SpotFlow aesthetics!
    // CartoDB Dark Matter tiles are gorgeous for dark glassmorphism designs
    L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
      attribution: '&copy; OpenStreetMap &copy; CARTO'
    }).addTo(map);

    mapRef.current = map;

    // Fix map layout on resize
    setTimeout(() => {
      map.invalidateSize();
    }, 100);

    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, [leafletLoaded, mode]);

  // Mode: Picker logic
  useEffect(() => {
    if (!leafletLoaded || !mapRef.current || mode !== 'picker') return;

    const L = window.L;
    const map = mapRef.current;

    // Cleanup previous marker
    if (pickerMarkerRef.current) {
      pickerMarkerRef.current.remove();
    }

    // Custom glowing ping marker for listing picker
    const pickerIcon = L.divIcon({
      className: 'custom-map-marker-picker',
      html: `
        <div style="position:relative; width:44px; height:44px;">
          <div style="
            position:absolute; inset:0;
            border-radius:50%;
            background: rgba(139,92,246,0.25);
            animation: pulseRing 1.8s ease-out infinite;
          "></div>
          <div style="
            position:absolute; top:50%; left:50%; transform:translate(-50%,-50%);
            width:28px; height:28px;
            background: radial-gradient(circle at 35% 35%, #c4b5fd, var(--accent-secondary));
            border: 3px solid white;
            border-radius: 50%;
            box-shadow: 0 0 0 3px rgba(139,92,246,0.4), 0 0 20px var(--accent-secondary), 0 4px 12px rgba(0,0,0,0.5);
          "></div>
        </div>`,
      iconSize: [44, 44],
      iconAnchor: [22, 22]
    });

    const marker = L.marker([initialLat, initialLng], {
      draggable: true,
      icon: pickerIcon
    }).addTo(map);

    pickerMarkerRef.current = marker;

    const lookupAddress = async (lat, lng) => {
      setAddressLookupLoading(true);
      try {
        const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1`);
        if (res.ok) {
          const data = await res.json();
          const dispName = data.display_name || `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
          onLocationSelected && onLocationSelected(dispName, lat, lng);
        }
      } catch (err) {
        console.error('Reverse lookup error:', err);
        onLocationSelected && onLocationSelected(`${lat.toFixed(4)}, ${lng.toFixed(4)}`, lat, lng);
      } finally {
        setAddressLookupLoading(false);
      }
    };

    marker.on('dragend', () => {
      const position = marker.getLatLng();
      lookupAddress(position.lat, position.lng);
    });

    map.on('click', (e) => {
      marker.setLatLng(e.latlng);
      lookupAddress(e.latlng.lat, e.latlng.lng);
    });

    // Lookup initial position once
    lookupAddress(initialLat, initialLng);

    return () => {
      map.off('click');
      if (pickerMarkerRef.current) {
        pickerMarkerRef.current.remove();
        pickerMarkerRef.current = null;
      }
    };
  }, [leafletLoaded, mode, initialLat, initialLng]);

  // Mode: Route logic
  useEffect(() => {
    if (!leafletLoaded || !mapRef.current || mode !== 'route') return;

    const L = window.L;
    const map = mapRef.current;

    // Cleanup previous layers
    if (startMarkerRef.current) startMarkerRef.current.remove();
    if (endMarkerRef.current) endMarkerRef.current.remove();
    if (routeLineRef.current) routeLineRef.current.remove();

    const endLat = routeEndLat || initialLat;
    const endLng = routeEndLng || initialLng;

    const startIcon = L.divIcon({
      className: 'route-start-marker',
      html: `
        <div style="position:relative; width:48px; height:48px;">
          <div style="
            position:absolute; inset:0;
            border-radius:50%;
            background: rgba(99,102,241,0.2);
            animation: pulseRing 2s ease-out infinite;
          "></div>
          <div style="
            position:absolute; top:50%; left:50%; transform:translate(-50%,-50%);
            width:28px; height:28px;
            background: radial-gradient(circle at 35% 35%, #a5b4fc, var(--accent-primary));
            border: 3px solid white;
            border-radius: 50%;
            box-shadow: 0 0 0 3px rgba(99,102,241,0.45), 0 0 22px var(--accent-primary), 0 4px 14px rgba(0,0,0,0.6);
            display:flex; align-items:center; justify-content:center;
          ">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="white"><circle cx="12" cy="12" r="5"/></svg>
          </div>
        </div>`,
      iconSize: [48, 48],
      iconAnchor: [24, 24]
    });

    const endIcon = L.divIcon({
      className: 'route-end-marker',
      html: `
        <div style="position:relative; width:56px; height:56px;">
          <div style="
            position:absolute; inset:0;
            border-radius:50%;
            background: rgba(16,185,129,0.2);
            animation: pulseRing 1.6s ease-out infinite;
          "></div>
          <div style="
            position:absolute; top:50%; left:50%; transform:translate(-50%,-50%);
            width:36px; height:36px;
            background: radial-gradient(circle at 35% 35%, #6ee7b7, var(--state-available));
            border: 3px solid white;
            border-radius: 50% 50% 50% 0;
            transform: translate(-50%,-50%) rotate(-45deg);
            box-shadow: 0 0 0 3px rgba(16,185,129,0.45), 0 0 24px var(--state-available), 0 6px 18px rgba(0,0,0,0.6);
          "></div>
          <div style="
            position:absolute; top:50%; left:50%; transform:translate(-50%,-60%);
            color:white; font-size:14px; font-weight:900;
          ">P</div>
        </div>`,
      iconSize: [56, 56],
      iconAnchor: [28, 48]
    });

    startMarkerRef.current = L.marker([routeStartLat, routeStartLng], { icon: startIcon })
      .bindPopup(`
        <div style="font-family:sans-serif; padding:4px;">
          <b style="color:#4f46e5; font-size:0.9rem;">📍 Your Location</b>
          <p style="margin:4px 0 0; font-size:0.78rem; color:#334155;">Starting point</p>
        </div>`)
      .addTo(map);

    endMarkerRef.current = L.marker([endLat, endLng], { icon: endIcon })
      .bindPopup(`
        <div style="font-family:sans-serif; padding:4px;">
          <b style="color:#10b981; font-size:0.9rem;">🅿️ Reserved Parking Bay</b>
          <p style="margin:4px 0 0; font-size:0.78rem; color:#334155;">Your destination</p>
        </div>`)
      .addTo(map);

    // Draw route path — thick glowing neon stroke for max visibility
    const points = [
      [routeStartLat, routeStartLng],
      [(routeStartLat + endLat) / 2 + 0.002, (routeStartLng + endLng) / 2 - 0.001],
      [endLat, endLng]
    ];

    // Glow underlayer
    L.polyline(points, {
      color: 'rgba(99,102,241,0.35)',
      weight: 18,
      opacity: 1,
      lineCap: 'round',
      lineJoin: 'round'
    }).addTo(map);

    routeLineRef.current = L.polyline(points, {
      color: '#818cf8',
      weight: 6,
      opacity: 1,
      dashArray: '14, 9',
      lineCap: 'round',
      lineJoin: 'round'
    }).addTo(map);

    // Fit map bounds to show complete path
    const bounds = L.latLngBounds([routeStartLat, routeStartLng], [endLat, endLng]);
    map.fitBounds(bounds, { padding: [40, 40] });

    return () => {
      if (startMarkerRef.current) startMarkerRef.current.remove();
      if (endMarkerRef.current) endMarkerRef.current.remove();
      if (routeLineRef.current) routeLineRef.current.remove();
    };
  }, [leafletLoaded, mode, routeStartLat, routeStartLng, routeEndLat, routeEndLng]);

  // Mode: Explore logic (Show slots pin list)
  useEffect(() => {
    if (!leafletLoaded || !mapRef.current || mode !== 'explore') return;

    const L = window.L;
    const map = mapRef.current;

    // Clear existing markers
    Object.values(markersRef.current).forEach(m => m.remove());
    markersRef.current = {};

    slots.forEach(slot => {
      if (!slot.lat || !slot.lng) return;

      const statusColor = slot.status === 'available' ? 'var(--state-available)' : 
                         (slot.status === 'reserved' ? 'var(--state-reserved)' : 'var(--state-occupied)');
      const shadowColor = slot.type === 'ev' ? 'var(--state-ev)' : statusColor;

      const isSelected = selectedSlot && selectedSlot.id === slot.id;
      const pinSize = isSelected ? 64 : 52;
      const pinInner = isSelected ? 48 : 38;
      const halfPin = pinSize / 2;

      const iconHtml = `
        <div style="position:relative; width:${pinSize}px; height:${pinSize + 12}px;">
          ${isSelected ? `<div style="
            position:absolute; inset:0;
            border-radius:50%;
            background: ${statusColor}33;
            animation: pulseRing 1.4s ease-out infinite;
          "></div>` : ''}
          <div class="spot-marker-pin" style="
            position:absolute;
            top:0; left:50%; transform:translateX(-50%);
            width: ${pinInner}px; height: ${pinInner}px;
            border-radius: 50% 50% 50% 0;
            background: radial-gradient(circle at 35% 35%, white 0%, ${statusColor} 55%);
            transform: translateX(-50%) rotate(-45deg);
            border: 3px solid white;
            box-shadow: 0 0 0 2px ${statusColor}88, 0 0 20px ${shadowColor}, 0 6px 18px rgba(0,0,0,0.6);
            display: flex;
            align-items: center;
            justify-content: center;
          ">
            <div style="
              transform: rotate(45deg);
              color: white;
              font-size: ${isSelected ? '0.75rem' : '0.65rem'};
              font-weight: 900;
              font-family: monospace;
              text-shadow: 0 1px 3px rgba(0,0,0,0.6);
              letter-spacing: -0.5px;
            ">${slot.name}</div>
          </div>
          <div style="
            position:absolute;
            bottom:0; left:50%; transform:translateX(-50%);
            width:6px; height:12px;
            background: linear-gradient(to bottom, ${statusColor}, transparent);
            border-radius: 0 0 3px 3px;
          "></div>
        </div>
      `;

      const customIcon = L.divIcon({
        className: 'custom-spot-marker',
        html: iconHtml,
        iconSize: [pinSize, pinSize + 12],
        iconAnchor: [halfPin, pinSize + 12]
      });

      const marker = L.marker([slot.lat, slot.lng], { icon: customIcon }).addTo(map);
      markersRef.current[slot.id] = marker;

      // Google maps navigation link
      const mapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${slot.lat},${slot.lng}`;

      // Build popup content
      const statusLabel = slot.status === 'available' ? '🟢 Available' : slot.status === 'reserved' ? '🟡 Reserved' : '🔴 Occupied';
      const popupHtml = document.createElement('div');
      popupHtml.style.cssText = 'color:#0f172a; padding:12px 14px; font-family:system-ui,sans-serif; min-width:220px; border-radius:8px;';
      popupHtml.innerHTML = `
        <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:10px; border-bottom:2px solid ${statusColor}; padding-bottom:8px;">
          <h4 style="margin:0; font-size:1.05rem; font-weight:800; color:#0f172a; letter-spacing:-0.3px;">🅿️ Slot ${slot.name}</h4>
          <span style="
            font-size:0.6rem; text-transform:uppercase; padding:3px 8px; border-radius:20px; font-weight:700;
            background:${statusColor}22; color:${statusColor}; border:1px solid ${statusColor}55;
          ">${slot.status}</span>
        </div>
        <div style="display:flex; gap:8px; margin-bottom:10px; flex-wrap:wrap;">
          <span style="
            font-size:0.68rem; text-transform:uppercase; padding:3px 8px; border-radius:20px; font-weight:700;
            background:${slot.type === 'ev' ? 'rgba(6,182,212,0.12)' : 'rgba(99,102,241,0.1)'};
            color:${slot.type === 'ev' ? '#0891b2' : '#4f46e5'}; border:1px solid ${slot.type === 'ev' ? '#0891b244' : '#4f46e544'};
          ">${slot.type === 'ev' ? '⚡ EV' : '🚗 Standard'}</span>
          <span style="font-size:0.68rem; color:#475569; background:#f1f5f9; padding:3px 8px; border-radius:20px;">${slot.parking_area_name || `Floor ${slot.floor}`}</span>
        </div>
        <div style="font-size:0.95rem; color:#0f172a; font-weight:700; margin-bottom:6px;">
          💰 $${(5 * slot.price_multiplier).toFixed(2)}<span style="font-size:0.7rem; font-weight:500; color:#64748b;">/hr base rate</span>
        </div>
        <p style="font-size:0.73rem; color:#64748b; margin:0 0 12px; line-height:1.4; display:flex; gap:4px; align-items:flex-start;">
          <span>📍</span><span>${slot.address || 'Address not listed'}</span>
        </p>
        <div style="display:flex; flex-direction:column; gap:8px;">
          <a href="${mapsUrl}" target="_blank" rel="noopener noreferrer" style="
            display:flex; align-items:center; justify-content:center; gap:6px;
            background:linear-gradient(135deg,#059669,#10b981); color:white; border-radius:8px;
            padding:10px; font-size:0.8rem; font-weight:700; text-decoration:none;
            box-shadow:0 4px 12px rgba(16,185,129,0.4); letter-spacing:0.2px;
          ">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polygon points="3 11 22 2 13 21 11 13 3 11"/></svg>
            Navigate with Google Maps
          </a>
          ${slot.status === 'available' ? `
            <button id="book-btn-${slot.id}" style="
              background:linear-gradient(135deg,#2563eb,#3b82f6); color:white; border:none; border-radius:8px;
              padding:10px; font-size:0.8rem; font-weight:700; cursor:pointer; width:100%;
              box-shadow:0 4px 12px rgba(59,130,246,0.4); letter-spacing:0.2px;
            ">
              ⚡ Instant Reserve Space
            </button>
          ` : `
            <div style="font-size:0.72rem; color:#b91c1c; font-weight:700; text-align:center; padding:8px; background:rgba(239,68,68,0.08); border-radius:8px; border:1px solid rgba(239,68,68,0.2);">
              ${statusLabel} — Unavailable
            </div>
          `}
        </div>
      `;

      marker.bindPopup(popupHtml);

      // Bind dynamic checkout trigger click
      marker.on('popupopen', () => {
        const btn = document.getElementById(`book-btn-${slot.id}`);
        if (btn) {
          btn.addEventListener('click', () => {
            onSelectSlot && onSelectSlot(slot);
          });
        }
      });
    });

  }, [leafletLoaded, mode, slots, selectedSlot]);

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%', minHeight: '350px' }}>
      {!leafletLoaded && (
        <div style={{
          position: 'absolute', inset: 0,
          background: 'rgba(10, 14, 23, 0.85)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          color: 'var(--text-secondary)', zIndex: 10,
          fontFamily: 'var(--font-family-title)', fontSize: '0.95rem'
        }}>
          <Compass size={24} style={{ animation: 'spin 3s linear infinite', marginRight: 10 }} />
          Calibrating geographical GPS map matrix...
        </div>
      )}
      
      {addressLookupLoading && (
        <div style={{
          position: 'absolute', top: 15, left: '50%', transform: 'translateX(-50%)',
          background: 'var(--bg-glass-heavy)', border: '1px solid var(--border-glass-glow)',
          padding: '6px 16px', borderRadius: '20px', color: 'white',
          fontSize: '0.75rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '8px',
          zIndex: 1000, boxShadow: 'var(--shadow-premium)'
        }}>
          <Compass size={12} style={{ animation: 'spin 1.5s linear infinite' }} />
          Resolving geographical street address...
        </div>
      )}

      <div 
        ref={mapContainerRef} 
        style={{ 
          width: '100%', 
          height: '100%', 
          minHeight: '350px',
          borderRadius: 'inherit'
        }} 
      />
    </div>
  );
}
