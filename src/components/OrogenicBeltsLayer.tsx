import React, { useMemo } from 'react';
import { Polyline, Popup, Tooltip } from 'react-leaflet';
import { smoothCurrentPath } from '../data/oceanCurrents';
import { OROGENIC_BELTS } from '../data/plateBoundaries';

export const OrogenicBeltsLayer: React.FC = () => {
  const segments = useMemo(
    () =>
      OROGENIC_BELTS.map((belt) => ({
        belt,
        smoothed: smoothCurrentPath(belt.coords, 6),
      })),
    [],
  );

  return (
    <>
      {segments.map(({ belt, smoothed }) => (
        <React.Fragment key={belt.id}>
          <Polyline
            positions={smoothed}
            pathOptions={{
              color: '#C2410C',
              weight: 18,
              opacity: 0.22,
              lineCap: 'round',
              lineJoin: 'round',
            }}
          >
            <Tooltip sticky opacity={0.96}>
              <span className="font-bold">{belt.beltName}</span>（新期造山帯）
            </Tooltip>
            <Popup autoPanPaddingTopLeft={[16, 130]} autoPanPaddingBottomRight={[240, 40]}>
              <div className="min-w-[190px] max-w-[250px] space-y-1.5 text-stone-900">
                <span className="inline-block rounded bg-orange-800 px-1.5 py-0.5 text-[10px] font-bold text-white">
                  新期造山帯
                </span>
                <div className="text-xs font-bold">{belt.beltName}</div>
                <div className="text-[11px] font-semibold text-stone-600">{belt.region}</div>
                <div className="rounded border border-stone-200 bg-[#F8F7F4] px-2 py-1 text-[11px] text-stone-800">
                  主な地形：{belt.landforms}
                </div>
                <p className="text-[11px] leading-relaxed text-stone-700">{belt.description}</p>
              </div>
            </Popup>
          </Polyline>

          <Polyline
            positions={smoothed}
            pathOptions={{
              color: '#9A3412',
              weight: 1.5,
              opacity: 0.45,
              dashArray: '4 4',
              interactive: false,
            }}
          />
        </React.Fragment>
      ))}
    </>
  );
};
