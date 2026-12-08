import React from 'react';
import { Polygon, Popup, Tooltip } from 'react-leaflet';
import {
  LANDFORM_CATEGORY_META,
  LANDFORM_REGIONS,
  type LandformCategory,
} from '../data/landforms';

interface LandformsLayerProps {
  activeCategories: LandformCategory[];
}

export const LandformsLayer: React.FC<LandformsLayerProps> = ({ activeCategories }) => {
  const allowed = new Set(activeCategories);
  const regions = LANDFORM_REGIONS.filter((region) => allowed.has(region.category));

  return (
    <>
      {regions.map((region) => {
        const meta = LANDFORM_CATEGORY_META[region.category];
        const baseWeight = region.category === 'old_orogenic' ? 1.8 : 1.5;
        const baseFillOpacity = region.category === 'old_orogenic' ? 0.28 : 0.23;

        return (
          <Polygon
            key={region.id}
            positions={region.coords}
            pathOptions={{
              color: meta.borderColor,
              weight: baseWeight,
              opacity: 0.78,
              dashArray: region.category === 'old_orogenic' ? '5 3' : undefined,
              fillColor: meta.color,
              fillOpacity: baseFillOpacity,
            }}
            eventHandlers={{
              mouseover: (e) => {
                e.target.setStyle({ fillOpacity: 0.4, weight: 2.6 });
              },
              mouseout: (e) => {
                e.target.setStyle({ fillOpacity: baseFillOpacity, weight: baseWeight });
              },
            }}
          >
            <Tooltip sticky opacity={0.96}>
              <span className="font-bold">{region.name}</span>（{meta.shortLabel}）
            </Tooltip>
            <Popup autoPanPaddingTopLeft={[16, 160]} autoPanPaddingBottomRight={[240, 40]}>
              <div className="min-w-[205px] max-w-[265px] space-y-1.5 text-stone-900">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span
                    className="rounded px-1.5 py-0.5 text-[10px] font-bold text-white"
                    style={{ backgroundColor: meta.color }}
                  >
                    {meta.shortLabel}・{meta.era}
                  </span>
                  <span className="rounded border border-stone-200 bg-[#F8F7F4] px-1.5 py-0.5 text-[10px] font-semibold text-stone-700">
                    {region.subType}
                  </span>
                </div>
                <div className="text-xs font-bold text-stone-900">{region.name}</div>
                <div className="text-[11px] font-semibold text-stone-600">{region.region}</div>
                <div className="rounded border border-stone-200 bg-[#F8F7F4] px-2 py-1 text-[11px] text-stone-800">
                  <span className="font-bold">主な資源：</span>
                  {region.keyResources.join('・')}
                </div>
                <p className="text-[11px] leading-relaxed text-stone-700">{region.description}</p>
              </div>
            </Popup>
          </Polygon>
        );
      })}
    </>
  );
};
