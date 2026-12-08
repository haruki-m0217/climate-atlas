import React, { useMemo } from 'react';
import L from 'leaflet';
import { Marker, Popup, Tooltip } from 'react-leaflet';
import {
  RESOURCE_DEPOSITS,
  RESOURCE_META,
  type ResourceCategory,
  type ResourceDeposit,
} from '../data/resources';

interface ResourcesLayerProps {
  visibleCategories: ResourceCategory[];
}

function createResourcePinIcon(deposit: ResourceDeposit): L.DivIcon {
  const meta = RESOURCE_META[deposit.category];
  return L.divIcon({
    className: 'resource-pin-wrapper',
    html: `<div class="resource-pin" style="background-color:${meta.color};">
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
        ${meta.svgInner}
      </svg>
    </div>`,
    iconSize: [44, 44],
    iconAnchor: [22, 22],
  });
}

export const ResourcesLayer: React.FC<ResourcesLayerProps> = ({ visibleCategories }) => {
  const depositsWithIcons = useMemo(() => {
    const allowed = new Set(visibleCategories);
    return RESOURCE_DEPOSITS.filter((d) => allowed.has(d.category)).map((deposit) => ({
      deposit,
      meta: RESOURCE_META[deposit.category],
      icon: createResourcePinIcon(deposit),
    }));
  }, [visibleCategories]);

  return (
    <>
      {depositsWithIcons.map(({ deposit, meta, icon }) => (
        <Marker key={deposit.id} position={[deposit.lat, deposit.lng]} icon={icon} zIndexOffset={400}>
          <Tooltip direction="top" offset={[0, -18]} opacity={0.96}>
            <span className="font-bold">{deposit.mineral}</span>：{deposit.name}
          </Tooltip>
          <Popup autoPanPaddingTopLeft={[16, 160]} autoPanPaddingBottomRight={[240, 40]}>
            <div className="min-w-[210px] max-w-[270px] space-y-1.5 text-stone-900">
              <div className="flex flex-wrap items-center gap-1.5">
                <span
                  className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-bold text-white"
                  style={{ backgroundColor: meta.color }}
                >
                  <svg
                    width="11"
                    height="11"
                    viewBox="0 0 16 16"
                    fill="none"
                    aria-hidden="true"
                    dangerouslySetInnerHTML={{ __html: meta.svgInner }}
                  />
                  {meta.label}
                </span>
                <span className="rounded border border-stone-200 bg-[#F8F7F4] px-1.5 py-0.5 text-[10px] font-bold text-stone-700">
                  {deposit.mineral}
                </span>
              </div>
              <div className="text-xs font-bold text-stone-900">{deposit.name}</div>
              <div className="text-[11px] font-semibold text-stone-600">{deposit.country}</div>
              <div className="rounded border border-amber-200 bg-amber-50/70 px-2 py-1 text-[11px] text-amber-950">
                <span className="font-bold">成因・地形：</span>
                {deposit.geologyLink}
              </div>
              <p className="text-[11px] leading-relaxed text-stone-700">{deposit.usesAndExamTip}</p>
            </div>
          </Popup>
        </Marker>
      ))}
    </>
  );
};
