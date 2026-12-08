import React, { useMemo } from 'react';
import L from 'leaflet';
import { Marker, Polyline, Popup, Tooltip } from 'react-leaflet';
import { OCEAN_CURRENTS, smoothCurrentPath, type OceanCurrent } from '../data/oceanCurrents';

function computeBearingDeg(from: [number, number], to: [number, number]): number {
  const dy = to[0] - from[0];
  const dx = to[1] - from[1];
  // Screen-space angle: +dx is East (0deg), +dy is North (-90deg)
  return -Math.atan2(dy, dx) * (180 / Math.PI);
}

function createArrowIcon(angleDeg: number, color: string): L.DivIcon {
  return L.divIcon({
    className: 'ocean-arrow-icon',
    html: `<div style="transform: rotate(${angleDeg.toFixed(1)}deg); width: 18px; height: 18px; display: flex; align-items: center; justify-content: center;">
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
        <path d="M2 8H13M13 8L8.5 3.5M13 8L8.5 12.5" stroke="${color}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>
    </div>`,
    iconSize: [18, 18],
    iconAnchor: [9, 9],
  });
}

const CurrentPopupContent: React.FC<{ current: OceanCurrent }> = ({ current }) => {
  const isWarm = current.type === 'warm';
  return (
    <div className="min-w-[190px] max-w-[240px] space-y-1.5 text-stone-900">
      <div className="flex items-center gap-1.5">
        <span
          className={`rounded px-1.5 py-0.5 text-[10px] font-bold text-white ${
            isWarm ? 'bg-red-700' : 'bg-blue-700'
          }`}
        >
          {isWarm ? '暖流' : '寒流'}
        </span>
        <span className="text-xs font-bold">{current.name}</span>
      </div>
      <p className="text-[11px] leading-relaxed text-stone-700">{current.effect}</p>
    </div>
  );
};

export const OceanCurrentsLayer: React.FC = () => {
  const rendered = useMemo(() => {
    return OCEAN_CURRENTS.map((current) => {
      const smoothed = smoothCurrentPath(current.coords, 8);
      const endIdx = smoothed.length - 1;
      const tipPos = smoothed[endIdx];
      const prevPos = smoothed[Math.max(0, endIdx - 2)];
      const angle = computeBearingDeg(prevPos, tipPos);
      const color = current.type === 'warm' ? '#DC2626' : '#1D4ED8';
      const arrowIcon = createArrowIcon(angle, color);

      return { current, smoothed, tipPos, arrowIcon, color };
    });
  }, []);

  return (
    <>
      {rendered.map(({ current, smoothed, tipPos, arrowIcon, color }) => (
        <React.Fragment key={current.id}>
          {/* Wider transparent hit buffer for easy touch on mobile/tablet */}
          <Polyline
            positions={smoothed}
            pathOptions={{
              color: '#FFFFFF',
              weight: 10,
              opacity: 0.45,
            }}
          >
            <Tooltip sticky opacity={0.96}>
              <span className="font-bold">{current.name}</span>（{current.type === 'warm' ? '暖流' : '寒流'}）
            </Tooltip>
            <Popup autoPanPaddingTopLeft={[16, 160]} autoPanPaddingBottomRight={[240, 40]}>
              <CurrentPopupContent current={current} />
            </Popup>
          </Polyline>

          {/* Crisp main current curve */}
          <Polyline
            positions={smoothed}
            pathOptions={{
              color,
              weight: 2.8,
              opacity: 0.88,
              dashArray: current.type === 'cold' ? '6 4' : undefined,
            }}
          >
            <Tooltip sticky opacity={0.96}>
              <span className="font-bold">{current.name}</span>（{current.type === 'warm' ? '暖流' : '寒流'}）
            </Tooltip>
            <Popup autoPanPaddingTopLeft={[16, 160]} autoPanPaddingBottomRight={[240, 40]}>
              <CurrentPopupContent current={current} />
            </Popup>
          </Polyline>

          {/* Arrowhead at destination */}
          <Marker position={tipPos} icon={arrowIcon} interactive={false} />
        </React.Fragment>
      ))}
    </>
  );
};
