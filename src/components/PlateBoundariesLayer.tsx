import React, { useMemo } from 'react';
import L from 'leaflet';
import { Marker, Polygon, Polyline, Popup, Tooltip } from 'react-leaflet';
import { smoothCurrentPath } from '../data/oceanCurrents';
import {
  MAJOR_PLATES,
  PLATE_BOUNDARIES,
  PLATE_BOUNDARY_META,
  PLATE_DRIFT_ARROWS,
  PLATE_POLYGONS,
  type PlateBoundary,
  type PlateDriftArrow,
} from '../data/plateBoundaries';

function computeAngleDeg(a: [number, number], b: [number, number]): number {
  const dy = b[0] - a[0];
  const dx = b[1] - a[1];
  return -Math.atan2(dy, dx) * (180 / Math.PI);
}

function createPlateMotionIcon(boundary: PlateBoundary, angleDeg: number): L.DivIcon {
  const color = PLATE_BOUNDARY_META[boundary.type].color;

  let innerSvg = '';
  if (boundary.type === 'convergent') {
    innerSvg = `
      <div style="transform: rotate(${(angleDeg + 90).toFixed(1)}deg); display:flex; align-items:center; justify-content:center; gap:2px; background:rgba(255,255,255,0.92); border:1.5px solid ${color}; border-radius:9999px; width:30px; height:22px; box-shadow:0 1px 4px rgba(0,0,0,0.16);">
        <svg class="plate-anim-converge-l" width="11" height="11" viewBox="0 0 12 12" fill="none">
          <path d="M1 6H10M10 6L6.5 2.5M10 6L6.5 9.5" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
        <svg class="plate-anim-converge-r" width="11" height="11" viewBox="0 0 12 12" fill="none">
          <path d="M11 6H2M2 6L5.5 2.5M2 6L5.5 9.5" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
      </div>`;
  } else if (boundary.type === 'divergent') {
    innerSvg = `
      <div style="transform: rotate(${(angleDeg + 90).toFixed(1)}deg); display:flex; align-items:center; justify-content:center; gap:2px; background:rgba(255,255,255,0.92); border:1.5px solid ${color}; border-radius:9999px; width:30px; height:22px; box-shadow:0 1px 4px rgba(0,0,0,0.16);">
        <svg class="plate-anim-diverge-l" width="11" height="11" viewBox="0 0 12 12" fill="none">
          <path d="M11 6H2M2 6L5.5 2.5M2 6L5.5 9.5" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
        <svg class="plate-anim-diverge-r" width="11" height="11" viewBox="0 0 12 12" fill="none">
          <path d="M1 6H10M10 6L6.5 2.5M10 6L6.5 9.5" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
      </div>`;
  } else {
    innerSvg = `
      <div style="transform: rotate(${angleDeg.toFixed(1)}deg); display:flex; flex-direction:column; align-items:center; justify-content:center; gap:0px; background:rgba(255,255,255,0.94); border:1.5px solid ${color}; border-radius:9999px; width:28px; height:24px; box-shadow:0 1px 4px rgba(0,0,0,0.16);">
        <svg class="plate-anim-transform-a" width="14" height="9" viewBox="0 0 14 9" fill="none">
          <path d="M1 4.5H12M12 4.5L9 1.5M12 4.5L9 7.5" stroke="${color}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
        <svg class="plate-anim-transform-b" width="14" height="9" viewBox="0 0 14 9" fill="none">
          <path d="M13 4.5H2M2 4.5L5 1.5M2 4.5L5 7.5" stroke="${color}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
      </div>`;
  }

  return L.divIcon({
    className: 'plate-motion-icon',
    html: `<div style="width:44px;height:44px;display:flex;align-items:center;justify-content:center;">${innerSvg}</div>`,
    iconSize: [44, 44],
    iconAnchor: [22, 22],
  });
}

function createDriftArrowIcon(arrow: PlateDriftArrow): L.DivIcon {
  return L.divIcon({
    className: 'plate-motion-icon',
    html: `<div style="width:44px;height:44px;display:flex;align-items:center;justify-content:center;">
      <div style="transform: rotate(${arrow.bearingDeg}deg); display:flex; align-items:center; justify-content:center;">
        <svg class="plate-drift-arrow" width="32" height="18" viewBox="0 0 32 18" fill="none">
          <path d="M3 9H27M27 9L20.5 3M27 9L20.5 15" stroke="#FFFFFF" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round" opacity="0.85"/>
          <path d="M3 9H27M27 9L20.5 3M27 9L20.5 15" stroke="${arrow.color}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
      </div>
    </div>`,
    iconSize: [44, 44],
    iconAnchor: [22, 22],
  });
}

function createPlateLabelIcon(name: string, minor?: boolean): L.DivIcon {
  const fontSize = minor ? '9.5px' : '10.5px';
  const padding = minor ? '1px 5px' : '1.5px 7px';
  return L.divIcon({
    className: 'plate-name-icon',
    html: `<div style="color:#292524;background:rgba(255,255,255,0.88);border:1px solid #D6D3D1;border-radius:4px;padding:${padding};font-size:${fontSize};font-weight:700;white-space:nowrap;letter-spacing:0.02em;box-shadow:0 1px 2px rgba(0,0,0,0.06);">${name}</div>`,
    iconSize: [minor ? 110 : 150, 22],
    iconAnchor: [minor ? 55 : 75, 11],
  });
}

const BoundaryPopupContent: React.FC<{ boundary: PlateBoundary }> = ({ boundary }) => {
  const meta = PLATE_BOUNDARY_META[boundary.type];
  return (
    <div className="min-w-[200px] max-w-[260px] space-y-1.5 text-stone-900">
      <div className="flex flex-wrap items-center gap-1.5">
        <span
          className="rounded px-1.5 py-0.5 text-[10px] font-bold text-white"
          style={{ backgroundColor: meta.color }}
        >
          {meta.symbol} {meta.label}
        </span>
      </div>
      <div className="text-xs font-bold text-stone-900">{boundary.name}</div>
      <div className="text-[11px] font-semibold text-stone-600">{boundary.plates}</div>
      <div className="rounded border border-stone-200 bg-[#F8F7F4] px-2 py-1 text-[11px] font-medium text-stone-800">
        主な地形：{boundary.landforms}
      </div>
      <p className="text-[11px] leading-relaxed text-stone-700">{boundary.description}</p>
    </div>
  );
};

export const PlateBoundariesLayer: React.FC = () => {
  const renderedBoundaries = useMemo(() => {
    return PLATE_BOUNDARIES.map((b) => {
      const smoothed = smoothCurrentPath(b.coords, 6);
      const rawIdx = Math.min(b.coords.length - 1, Math.max(0, b.motionPointIndex));
      const approxSmoothIdx = Math.min(smoothed.length - 2, Math.max(1, rawIdx * 6));
      const pt = smoothed[approxSmoothIdx];
      const nextPt = smoothed[approxSmoothIdx + 1];
      const angle = computeAngleDeg(pt, nextPt);
      const meta = PLATE_BOUNDARY_META[b.type];
      const motionIcon = createPlateMotionIcon(b, angle);

      return { boundary: b, smoothed, pt, motionIcon, color: meta.color };
    });
  }, []);

  const renderedDriftArrows = useMemo(
    () =>
      PLATE_DRIFT_ARROWS.map((arrow) => ({
        arrow,
        icon: createDriftArrowIcon(arrow),
      })),
    [],
  );

  const plateLabels = useMemo(
    () =>
      MAJOR_PLATES.map((p) => ({
        ...p,
        icon: createPlateLabelIcon(p.name, p.minor),
      })),
    [],
  );

  return (
    <>
      {/* Translucent Atlas-Tone Plate Polygons */}
      {PLATE_POLYGONS.map((poly) => (
        <Polygon
          key={poly.id}
          positions={poly.coords}
          pathOptions={{
            color: poly.color,
            weight: 0.9,
            opacity: 0.4,
            fillColor: poly.color,
            fillOpacity: 0.17,
            interactive: false,
          }}
        />
      ))}

      {/* Internal Plate Drift Direction Arrows */}
      {renderedDriftArrows.map(({ arrow, icon }) => (
        <Marker key={arrow.id} position={arrow.position} icon={icon}>
          <Tooltip direction="top" offset={[0, -14]} opacity={0.96}>
            <span className="font-bold">{arrow.plateName}</span>：{arrow.directionLabel}
          </Tooltip>
          <Popup autoPanPaddingTopLeft={[16, 160]} autoPanPaddingBottomRight={[240, 40]}>
            <div className="min-w-[190px] max-w-[250px] space-y-1.5 text-stone-900">
              <span
                className="inline-block rounded px-1.5 py-0.5 text-[10px] font-bold text-white"
                style={{ backgroundColor: arrow.color }}
              >
                プレート進行方向
              </span>
              <div className="text-xs font-bold">{arrow.plateName}</div>
              <div className="text-[11px] font-semibold text-stone-700">{arrow.directionLabel}</div>
              <p className="text-[11px] leading-relaxed text-stone-600">{arrow.description}</p>
            </div>
          </Popup>
        </Marker>
      ))}

      {/* Major Plate Name Labels */}
      {plateLabels.map((plate) => (
        <Marker key={plate.id} position={plate.position} icon={plate.icon} interactive={false} />
      ))}

      {/* Plate Boundary Lines & Animated Motion Markers */}
      {renderedBoundaries.map(({ boundary, smoothed, pt, motionIcon, color }) => {
        const dashArray =
          boundary.type === 'divergent'
            ? '7 5'
            : boundary.type === 'transform'
              ? '3 5'
              : '10 3';

        return (
          <React.Fragment key={boundary.id}>
            <Polyline
              positions={smoothed}
              pathOptions={{
                color: '#FFFFFF',
                weight: 10,
                opacity: 0.45,
              }}
            >
              <Tooltip sticky opacity={0.96}>
                <span className="font-bold">{boundary.name}</span>（{PLATE_BOUNDARY_META[boundary.type].shortLabel}）
              </Tooltip>
              <Popup autoPanPaddingTopLeft={[16, 160]} autoPanPaddingBottomRight={[240, 40]}>
                <BoundaryPopupContent boundary={boundary} />
              </Popup>
            </Polyline>

            <Polyline
              positions={smoothed}
              pathOptions={{
                color,
                weight: 2.8,
                opacity: 0.9,
                dashArray,
                className: 'plate-line-flow',
              }}
            >
              <Tooltip sticky opacity={0.96}>
                <span className="font-bold">{boundary.name}</span>（{PLATE_BOUNDARY_META[boundary.type].shortLabel}）
              </Tooltip>
              <Popup autoPanPaddingTopLeft={[16, 160]} autoPanPaddingBottomRight={[240, 40]}>
                <BoundaryPopupContent boundary={boundary} />
              </Popup>
            </Polyline>

            <Marker position={pt} icon={motionIcon}>
              <Tooltip direction="top" offset={[0, -14]} opacity={0.96}>
                <span className="font-bold">{boundary.name}</span>
              </Tooltip>
              <Popup autoPanPaddingTopLeft={[16, 160]} autoPanPaddingBottomRight={[240, 40]}>
                <BoundaryPopupContent boundary={boundary} />
              </Popup>
            </Marker>
          </React.Fragment>
        );
      })}
    </>
  );
};
