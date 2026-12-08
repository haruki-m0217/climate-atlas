import React, { useMemo } from 'react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  PointElement,
  LineElement,
  BarController,
  LineController,
  ScatterController,
  Tooltip,
  Legend,
  type ChartOptions,
  type ChartType,
  type Plugin,
  type ChartData,
} from 'chart.js';
import { Chart } from 'react-chartjs-2';
import type { CityData } from '../types/climate';
import {
  SILHOUETTE_ORDER,
  SILHOUETTE_PATTERNS,
  classifyHythergraphSilhouette,
} from '../utils/silhouette';

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  PointElement,
  LineElement,
  BarController,
  LineController,
  ScatterController,
  Tooltip,
  Legend,
);

export type ChartMode = 'climograph' | 'hythergraph';

interface ClimateChartProps {
  city: CityData;
  chartType: ChartMode;
  showThresholds: boolean;
  showSilhouetteGuide?: boolean;
  compact?: boolean;
  ultraCompact?: boolean;
  hideLegend?: boolean;
  heightClass?: string;
  tempBounds?: { min: number; max: number };
  precipMax?: number;
}

const MONTH_LABELS = ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月'];
const COMPACT_MONTH_LABELS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'];

const THRESHOLD_LINES = [
  { value: 18, label: '18.0℃ (熱帯A)', color: '#0F766E' },
  { value: 10, label: '10.0℃ (寒帯E)', color: '#475569' },
  { value: -3, label: '-3.0℃ (C/D境界)', color: '#2E5A88' },
];

const METRIC_FONT_FAMILY =
  "'JetBrains Mono', ui-monospace, 'SFMono-Regular', 'Cascadia Mono', Menlo, Consolas, monospace";

export function computeSharedScale(cities: CityData[]): {
  tempBounds: { min: number; max: number };
  precipMax: number;
} {
  const allTemps = cities.flatMap((c) => c.temp);
  const allPrecips = cities.flatMap((c) => c.precip);
  const rawMin = Math.min(...allTemps, -5);
  const rawMax = Math.max(...allTemps, 30);
  const min = Math.floor((rawMin - 3) / 5) * 5;
  const max = Math.ceil((rawMax + 3) / 5) * 5;
  const maxP = Math.max(...allPrecips, 100);
  const precipMax = Math.ceil((maxP * 1.15) / 50) * 50;
  return { tempBounds: { min, max }, precipMax };
}

export const ClimateChart: React.FC<ClimateChartProps> = ({
  city,
  chartType,
  showThresholds,
  showSilhouetteGuide = false,
  compact = false,
  ultraCompact = false,
  hideLegend = false,
  heightClass,
  tempBounds,
  precipMax,
}) => {
  const silhouette = useMemo(() => classifyHythergraphSilhouette(city), [city]);

  const computedTempBounds = useMemo(() => {
    if (tempBounds) return tempBounds;
    const minT = Math.min(...city.temp);
    const maxT = Math.max(...city.temp);
    const floorMin = Math.floor((Math.min(minT, showThresholds ? -5 : minT) - 3) / 5) * 5;
    const ceilMax = Math.ceil((Math.max(maxT, showThresholds ? 20 : maxT) + 3) / 5) * 5;
    return {
      min: Math.min(floorMin, -5),
      max: Math.max(ceilMax, 30),
    };
  }, [city.temp, showThresholds, tempBounds]);

  const computedPrecipMax = useMemo(() => {
    if (precipMax) return precipMax;
    const maxP = Math.max(...city.precip, 50);
    return Math.max(100, Math.ceil((maxP * 1.15) / 50) * 50);
  }, [city.precip, precipMax]);

  const createThresholdPlugin = <T extends ChartType>() =>
    ({
      id: 'koppenThresholds',
      afterDatasetsDraw(chart) {
        if (!showThresholds) return;
        const { ctx, chartArea, scales } = chart;
        const yTempScale = scales.yTemp ?? scales.y;
        if (!yTempScale || !chartArea) return;

        ctx.save();
        for (const item of THRESHOLD_LINES) {
          const yPos = yTempScale.getPixelForValue(item.value);
          if (yPos < chartArea.top - 4 || yPos > chartArea.bottom + 4) continue;

          ctx.beginPath();
          ctx.setLineDash([4, 4]);
          ctx.strokeStyle = item.color;
          ctx.lineWidth = 1.4;
          ctx.moveTo(chartArea.left, yPos);
          ctx.lineTo(chartArea.right, yPos);
          ctx.stroke();

          ctx.setLineDash([]);
          ctx.font = `600 10px ${METRIC_FONT_FAMILY}`;
          const textWidth = ctx.measureText(item.label).width;
          const boxX = Math.max(chartArea.left + 6, Math.min(chartArea.right - textWidth - 8, chartArea.right - textWidth - 10));
          const boxY = Math.max(chartArea.top + 2, yPos - 15);

          ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
          ctx.fillRect(boxX - 3, boxY - 1, textWidth + 6, 13);
          ctx.fillStyle = item.color;
          ctx.fillText(item.label, boxX, boxY + 9);
        }
        ctx.restore();
      },
    }) satisfies Plugin<T>;

  const climoThresholdPlugin = useMemo(() => createThresholdPlugin<'bar' | 'line'>(), [showThresholds]);
  const hytherThresholdPlugin = useMemo(() => createThresholdPlugin<'line'>(), [showThresholds]);

  const hytherSilhouettePlugin = useMemo<Plugin<'line'>>(() => {
    return {
      id: 'hytherSilhouetteGuide',
      beforeDatasetsDraw(chart) {
        if (chartType !== 'hythergraph' || !showSilhouetteGuide) return;
        const { ctx, chartArea, scales } = chart;
        if (!chartArea || !scales.x || !scales.y) return;

        const xs = city.precip.map((p) => scales.x.getPixelForValue(p));
        const ys = city.temp.map((t) => scales.y.getPixelForValue(t));
        const minX = Math.min(...xs);
        const maxX = Math.max(...xs);
        const minY = Math.min(...ys);
        const maxY = Math.max(...ys);
        const cx = (minX + maxX) / 2;
        const cy = (minY + maxY) / 2;

        ctx.save();
        ctx.strokeStyle = silhouette.color;
        ctx.fillStyle = silhouette.color;
        ctx.globalAlpha = 0.22;
        ctx.lineWidth = 10;
        ctx.lineCap = 'round';

        const padX = Math.max(22, (maxX - minX) / 2 + 12);
        const padY = Math.max(22, (maxY - minY) / 2 + 12);

        if (silhouette.id === 'down-right') {
          ctx.beginPath();
          ctx.moveTo(Math.max(chartArea.left + 12, cx - padX), Math.max(chartArea.top + 12, cy - padY));
          ctx.lineTo(Math.min(chartArea.right - 12, cx + padX), Math.min(chartArea.bottom - 12, cy + padY));
          ctx.stroke();
        } else if (silhouette.id === 'up-right') {
          ctx.beginPath();
          ctx.moveTo(Math.max(chartArea.left + 12, cx - padX), Math.min(chartArea.bottom - 12, cy + padY));
          ctx.lineTo(Math.min(chartArea.right - 12, cx + padX), Math.max(chartArea.top + 12, cy - padY));
          ctx.stroke();
        } else if (silhouette.id === 'tall-narrow') {
          ctx.beginPath();
          ctx.ellipse(cx, cy, 18, Math.max(30, padY), 0, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.arc(cx, cy, 24, 0, Math.PI * 2);
          ctx.fill();
        }

        // Pattern badge at top-left of plot
        ctx.globalAlpha = 0.94;
        const badgeText = `${silhouette.symbol} ${silhouette.label}`;
        ctx.font = '700 11px sans-serif';
        const tw = ctx.measureText(badgeText).width;
        const bx = chartArea.left + 8;
        const by = chartArea.top + 8;
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(bx, by, tw + 14, 22);
        ctx.strokeStyle = silhouette.color;
        ctx.lineWidth = 1.2;
        ctx.strokeRect(bx, by, tw + 14, 22);
        ctx.fillStyle = silhouette.color;
        ctx.textBaseline = 'middle';
        ctx.textAlign = 'left';
        ctx.fillText(badgeText, bx + 7, by + 11);

        ctx.restore();
      },
    };
  }, [chartType, showSilhouetteGuide, city.precip, city.temp, silhouette]);

  const hytherMonthLabelsPlugin = useMemo<Plugin<'line'>>(() => {
    return {
      id: 'hytherMonthLabels',
      afterDatasetsDraw(chart) {
        if (chartType !== 'hythergraph') return;
        const meta = chart.getDatasetMeta(0);
        if (!meta?.data) return;
        const { ctx } = chart;

        ctx.save();
        ctx.font = `700 9.5px ${METRIC_FONT_FAMILY}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineWidth = 3;
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.95)';

        const placed: { x: number; y: number }[] = [];
        for (let i = 0; i < 12; i += 1) {
          const pt = meta.data[i];
          if (!pt) continue;
          const monthNum = i + 1;
          const isKeyMonth = monthNum === 1 || monthNum === 7;
          let labelX = pt.x;
          let labelY = pt.y - 10;

          const tooClose = placed.some(
            (p) => Math.abs(p.x - labelX) < 12 && Math.abs(p.y - labelY) < 11,
          );
          if (tooClose) {
            labelY = i % 2 === 0 ? pt.y + 11 : pt.y - 17;
            labelX = pt.x + (i % 2 === 0 ? 7 : -7);
          }

          labelX = Math.max(chart.chartArea.left + 8, Math.min(chart.chartArea.right - 8, labelX));
          labelY = Math.max(chart.chartArea.top + 8, Math.min(chart.chartArea.bottom - 8, labelY));

          placed.push({ x: labelX, y: labelY });
          ctx.strokeText(`${monthNum}`, labelX, labelY);
          ctx.fillStyle = isKeyMonth ? '#B91C1C' : '#44403C';
          ctx.fillText(`${monthNum}`, labelX, labelY);
        }
        ctx.restore();
      },
    };
  }, [chartType]);

  const boxHeight = heightClass ?? (compact ? 'h-44' : 'h-60 sm:h-68');

  if (chartType === 'climograph') {
    const data: ChartData<'bar' | 'line', number[], string> = {
      labels: compact ? COMPACT_MONTH_LABELS : MONTH_LABELS,
      datasets: [
        {
          type: 'line' as const,
          label: '気温 (℃)',
          data: city.temp,
          yAxisID: 'yTemp',
          borderColor: '#DC2626',
          backgroundColor: 'rgba(220, 38, 38, 0.1)',
          borderWidth: ultraCompact ? 1.8 : 2.2,
          pointRadius: ultraCompact ? 1.6 : compact ? 2 : 3,
          pointHoverRadius: 5,
          pointBackgroundColor: '#FFFFFF',
          pointBorderColor: '#DC2626',
          pointBorderWidth: ultraCompact ? 1.2 : 1.8,
          tension: 0.22,
          order: 1,
        },
        {
          type: 'bar' as const,
          label: '降水量 (mm)',
          data: city.precip,
          yAxisID: 'yPrecip',
          backgroundColor: 'rgba(37, 99, 235, 0.62)',
          hoverBackgroundColor: 'rgba(29, 78, 216, 0.85)',
          borderRadius: 2,
          barPercentage: 0.68,
          order: 2,
        },
      ],
    };

    const options: ChartOptions<'bar' | 'line'> = {
      responsive: true,
      maintainAspectRatio: false,
      layout: {
        padding: ultraCompact ? { left: 0, right: 2, top: 2, bottom: 0 } : { left: 0, right: 4, top: 4, bottom: 0 },
      },
      animation: { duration: 200 },
      interaction: {
        mode: 'index',
        intersect: false,
      },
      plugins: {
        legend: {
          display: !hideLegend,
          position: 'top',
          labels: {
            boxWidth: 10,
            usePointStyle: true,
            font: { size: 11, weight: 'bold' },
            color: '#44403C',
          },
        },
        tooltip: {
          backgroundColor: '#1C1917',
          padding: 9,
          cornerRadius: 6,
          callbacks: {
            label: (ctx) => {
              const val = ctx.parsed.y;
              return ctx.dataset.yAxisID === 'yTemp'
                ? ` 気温: ${val} ℃`
                : ` 降水量: ${val} mm`;
            },
          },
        },
      },
      scales: {
        x: {
          grid: { display: false },
          ticks: {
            font: { size: ultraCompact ? 8 : compact ? 9 : 10.5 },
            color: '#57534E',
            maxRotation: 0,
            autoSkip: ultraCompact,
            maxTicksLimit: ultraCompact ? 6 : 12,
            padding: ultraCompact ? 1 : 3,
          },
        },
        yTemp: {
          type: 'linear',
          position: 'left',
          min: computedTempBounds.min,
          max: computedTempBounds.max,
          title: {
            display: !compact && !ultraCompact,
            text: '気温 (℃)',
            color: '#B91C1C',
            font: { size: 10.5, weight: 'bold' },
          },
          ticks: {
            color: '#B91C1C',
            font: { size: ultraCompact ? 8.5 : 10, family: METRIC_FONT_FAMILY },
            maxTicksLimit: ultraCompact ? 5 : 8,
            padding: ultraCompact ? 2 : 4,
          },
          grid: {
            color: 'rgba(28, 25, 23, 0.06)',
          },
        },
        yPrecip: {
          type: 'linear',
          position: 'right',
          min: 0,
          max: computedPrecipMax,
          title: {
            display: !compact && !ultraCompact,
            text: '降水量 (mm)',
            color: '#1D4ED8',
            font: { size: 10.5, weight: 'bold' },
          },
          ticks: {
            color: '#1D4ED8',
            font: { size: ultraCompact ? 8.5 : 10, family: METRIC_FONT_FAMILY },
            maxTicksLimit: ultraCompact ? 5 : 8,
            padding: ultraCompact ? 2 : 4,
          },
          grid: {
            drawOnChartArea: false,
          },
        },
      },
    };

    return (
      <div className={`relative min-w-0 w-full overflow-hidden ${boxHeight}`}>
        <Chart
          key={`climo-${city.id}-${showThresholds}`}
          type="bar"
          data={data}
          options={options}
          plugins={[climoThresholdPlugin]}
        />
      </div>
    );
  }

  // Hythergraph
  const loopPoints = [
    ...city.temp.map((t, i) => ({
      x: city.precip[i],
      y: t,
      month: MONTH_LABELS[i],
    })),
    {
      x: city.precip[0],
      y: city.temp[0],
      month: '1月 (循環)',
    },
  ];

  const hytherData: ChartData<'line', { x: number; y: number; month: string }[]> = {
    datasets: [
      {
        label: '月別推移 (1→12月)',
        data: loopPoints,
        borderColor: '#0F766E',
        backgroundColor: 'rgba(15, 118, 110, 0.1)',
        borderWidth: 2,
        pointRadius: loopPoints.map((_, idx) => (idx === 0 || idx === 6 ? 5 : 3)),
        pointBackgroundColor: loopPoints.map((_, idx) =>
          idx === 0 ? '#DC2626' : idx === 6 ? '#1D4ED8' : '#0F766E',
        ),
        pointBorderColor: '#FFFFFF',
        pointBorderWidth: 1.4,
        showLine: true,
        tension: 0.12,
      },
    ],
  };

  const hytherOptions: ChartOptions<'line'> = {
    responsive: true,
    maintainAspectRatio: false,
    animation: { duration: 200 },
    plugins: {
      legend: {
        display: !hideLegend,
        position: 'top',
        labels: {
          boxWidth: 10,
          font: { size: 11, weight: 'bold' },
          color: '#44403C',
        },
      },
      tooltip: {
        backgroundColor: '#1C1917',
        padding: 9,
        cornerRadius: 6,
        callbacks: {
          title: (items) => {
            const raw = items[0]?.raw as { month?: string } | undefined;
            return raw?.month ?? '';
          },
          label: (ctx) => `気温: ${ctx.parsed.y} ℃ / 降水量: ${ctx.parsed.x} mm`,
        },
      },
    },
    scales: {
      x: {
        type: 'linear',
        min: 0,
        max: computedPrecipMax,
        title: {
          display: !compact,
          text: '月降水量 (mm)',
          color: '#1D4ED8',
          font: { size: 10.5, weight: 'bold' },
        },
        ticks: {
          font: { size: ultraCompact ? 8.5 : 10, family: METRIC_FONT_FAMILY },
          color: '#57534E',
          maxTicksLimit: ultraCompact ? 5 : 8,
        },
        grid: { color: 'rgba(28, 25, 23, 0.06)' },
      },
      y: {
        type: 'linear',
        min: computedTempBounds.min,
        max: computedTempBounds.max,
        title: {
          display: !compact && !ultraCompact,
          text: '月平均気温 (℃)',
          color: '#B91C1C',
          font: { size: 10.5, weight: 'bold' },
        },
        ticks: {
          font: { size: ultraCompact ? 8.5 : 10, family: METRIC_FONT_FAMILY },
          color: '#57534E',
          maxTicksLimit: ultraCompact ? 5 : 8,
        },
        grid: { color: 'rgba(28, 25, 23, 0.06)' },
      },
    },
  };

  return (
    <div className="space-y-2 min-w-0">
      <div className={`relative min-w-0 w-full overflow-hidden ${boxHeight}`}>
        <Chart
          key={`hyther-${city.id}-${showThresholds}-${showSilhouetteGuide}`}
          type="line"
          data={hytherData as unknown as ChartData<'line', number[], string>}
          options={hytherOptions}
          plugins={[hytherSilhouettePlugin, hytherThresholdPlugin, hytherMonthLabelsPlugin]}
        />
      </div>

      {!hideLegend && (
        <div className="flex items-center justify-center gap-4 text-[11px] text-stone-500">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-red-600" />
            1月
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-blue-700" />
            7月
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-teal-700" />
            その他の月
          </span>
        </div>
      )}

      {showSilhouetteGuide && (
        <div className="rounded-lg border border-stone-200 bg-[#F8F7F4] p-2.5">
          <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
            {SILHOUETTE_ORDER.map((id) => {
              const info = SILHOUETTE_PATTERNS[id];
              const isMatch = info.id === silhouette.id;
              return (
                <div
                  key={id}
                  className={`rounded-md border px-2 py-1.5 text-left transition ${
                    isMatch
                      ? `${info.bgClass} ${info.borderClass} text-stone-900`
                      : 'border-stone-200 bg-white text-stone-500 opacity-75'
                  }`}
                >
                  <div className="flex items-center gap-1 text-xs font-bold">
                    <span className="font-metric">{info.symbol}</span>
                    <span>{info.label}</span>
                  </div>
                  <div className="font-metric mt-0.5 truncate text-[10px]">{info.climates}</div>
                </div>
              );
            })}
          </div>
          <p className="mt-2 text-[11px] leading-relaxed text-stone-700">
            <span className="font-bold text-stone-900">判定：{silhouette.symbol} {silhouette.label}</span>
            （{silhouette.climates}）— {silhouette.summary}
          </p>
        </div>
      )}
    </div>
  );
};
