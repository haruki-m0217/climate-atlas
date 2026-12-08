import React from 'react';
import L from 'leaflet';
import { Marker, Rectangle } from 'react-leaflet';

interface PressureBeltsLayerProps {
  /** 1 (北半球の冬・1月) 〜 7 (北半球の夏・7月) */
  seasonMonth: number;
}

function createBeltLabel(text: string, sub: string, borderColor: string, textColor: string): L.DivIcon {
  return L.divIcon({
    className: 'pressure-label-icon',
    html: `<div style="background:rgba(255,255,255,0.92);color:${textColor};border:1px solid ${borderColor};border-radius:6px;padding:2px 8px;font-size:10px;font-weight:700;white-space:nowrap;box-shadow:0 1px 3px rgba(0,0,0,0.08);">
      ${text} <span style="font-weight:500;opacity:0.85;">(${sub})</span>
    </div>`,
    iconSize: [190, 22],
    iconAnchor: [95, 11],
  });
}

export const PressureBeltsLayer: React.FC<PressureBeltsLayerProps> = ({ seasonMonth }) => {
  // 1月: -8° (南へ移動) 〜 4月: +1° 〜 7月: +10° (北へ移動)
  const shift = -8 + ((seasonMonth - 1) / 6) * 18;

  const itczCenter = shift;
  const northHighCenter = 28 + shift;
  const southHighCenter = -28 + shift;

  const halfWidth = 6;

  return (
    <>
      {/* 北半球 亜熱帯高圧帯 */}
      <Rectangle
        bounds={[
          [northHighCenter - halfWidth, -180],
          [northHighCenter + halfWidth, 180],
        ]}
        pathOptions={{
          color: '#B45309',
          weight: 1,
          dashArray: '4 4',
          fillColor: '#F59E0B',
          fillOpacity: 0.16,
          interactive: false,
        }}
      />
      <Marker
        position={[northHighCenter, 18]}
        icon={createBeltLabel('亜熱帯高圧帯（北）', '下降気流・乾燥', '#B45309', '#92400E')}
        interactive={false}
      />

      {/* 赤道低圧帯 (熱帯収束帯 / ITCZ) */}
      <Rectangle
        bounds={[
          [itczCenter - halfWidth, -180],
          [itczCenter + halfWidth, 180],
        ]}
        pathOptions={{
          color: '#0F766E',
          weight: 1.2,
          dashArray: '4 4',
          fillColor: '#14B8A6',
          fillOpacity: 0.18,
          interactive: false,
        }}
      />
      <Marker
        position={[itczCenter, 18]}
        icon={createBeltLabel('赤道低圧帯 (ITCZ)', '上昇気流・多雨', '#0F766E', '#115E59')}
        interactive={false}
      />

      {/* 南半球 亜熱帯高圧帯 */}
      <Rectangle
        bounds={[
          [southHighCenter - halfWidth, -180],
          [southHighCenter + halfWidth, 180],
        ]}
        pathOptions={{
          color: '#B45309',
          weight: 1,
          dashArray: '4 4',
          fillColor: '#F59E0B',
          fillOpacity: 0.16,
          interactive: false,
        }}
      />
      <Marker
        position={[southHighCenter, 18]}
        icon={createBeltLabel('亜熱帯高圧帯（南）', '下降気流・乾燥', '#B45309', '#92400E')}
        interactive={false}
      />
    </>
  );
};
