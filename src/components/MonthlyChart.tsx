'use client';

import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { useTheme } from 'next-themes';
import { ChartColumn, Download, PieChart, TrendingUp } from 'lucide-react';
import type { DailyAttendanceItem, MonthlyAttendanceItem } from '@/app/api/attendance/lookup/route';

type ViewMode = 'bars' | 'donut' | 'trend';
type BarStatus = 'Present' | 'Absent' | 'Half Present' | 'Error';

interface StatusPalette {
  status: BarStatus;
  meaning: string;
  dailyStatus: DailyAttendanceItem['status'];
  front: string;
  side: string;
  top: string;
  glow: string;
}

const STATUS_PALETTES: StatusPalette[] = [
  {
    status: 'Present',
    meaning: 'Attended',
    dailyStatus: 'Present',
    front: '#22c55e',
    side: '#15803d',
    top: '#86efac',
    glow: 'rgba(34, 197, 94, 0.35)',
  },
  {
    status: 'Absent',
    meaning: 'Missed',
    dailyStatus: 'Absent',
    front: '#f43f5e',
    side: '#be123c',
    top: '#fda4af',
    glow: 'rgba(244, 63, 94, 0.35)',
  },
  {
    status: 'Half Present',
    meaning: 'Half day',
    dailyStatus: 'Half Day',
    front: '#facc15',
    side: '#ca8a04',
    top: '#fef08a',
    glow: 'rgba(250, 204, 21, 0.32)',
  },
  {
    status: 'Error',
    meaning: 'Log error',
    dailyStatus: 'Error',
    front: '#a855f7',
    side: '#7e22ce',
    top: '#d8b4fe',
    glow: 'rgba(168, 85, 247, 0.36)',
  },
];

const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function getStatusCount(item: MonthlyAttendanceItem, status: BarStatus): number {
  switch (status) {
    case 'Present':
      return Math.max(0, item.attendedDays);
    case 'Absent':
      return typeof item.absentDays === 'number'
        ? Math.max(0, item.absentDays)
        : Math.max(0, item.workingDays - item.attendedDays);
    case 'Half Present':
      return typeof item.halfPresentDays === 'number' ? Math.max(0, item.halfPresentDays) : 0;
    case 'Error':
      return typeof item.errorDays === 'number' ? Math.max(0, item.errorDays) : 0;
  }
}

function monthLabelToPrefix(label: string): string | null {
  const parts = label.trim().split(/\s+/);
  if (parts.length !== 2) return null;
  const mIdx = MONTHS_SHORT.findIndex((m) => m.toLowerCase() === parts[0].slice(0, 3).toLowerCase());
  if (mIdx < 0) return null;
  return `${parts[1]}-${String(mIdx + 1).padStart(2, '0')}`;
}

interface BarEntry {
  id: string;
  month: string;
  palette: StatusPalette;
  value: number;
  x: number;
  width: number;
  orderIndex: number;
}

export function MonthlyChart({
  data,
  daily,
  overallPercentage,
}: {
  data: MonthlyAttendanceItem[];
  daily?: DailyAttendanceItem[];
  overallPercentage?: number;
}) {
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === 'dark';

  const sectionRef = useRef<HTMLElement | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [hasEntered, setHasEntered] = useState(false);
  const [view, setView] = useState<ViewMode>('bars');
  const [viewEntered, setViewEntered] = useState(false);
  const [hiddenStatuses, setHiddenStatuses] = useState<Set<BarStatus>>(new Set());
  const [selectedBarId, setSelectedBarId] = useState<string | null>(null);
  const [hoveredBarId, setHoveredBarId] = useState<string | null>(null);
  const [hoveredDonutStatus, setHoveredDonutStatus] = useState<BarStatus | null>(null);
  const [selectedDonutStatus, setSelectedDonutStatus] = useState<BarStatus | null>(null);
  const [hoveredTrendIdx, setHoveredTrendIdx] = useState<number | null>(null);
  const [selectedTrendIdx, setSelectedTrendIdx] = useState<number | null>(null);

  const activeBarId = hoveredBarId ?? selectedBarId;
  const activeDonutStatus = hoveredDonutStatus ?? selectedDonutStatus;
  const activeTrendIdx = hoveredTrendIdx ?? selectedTrendIdx;
  const stageReady = hasEntered && (reducedMotion || viewEntered);

  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- sync client-only media query after hydration
      setReducedMotion(true);
      setHasEntered(true);
      setViewEntered(true);
      return;
    }
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setHasEntered(true);
      setViewEntered(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setHasEntered(true);
          observer.disconnect();
        }
      },
      { threshold: 0.15 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (reducedMotion) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- keep viewEntered true when reduced motion is enabled
      setViewEntered(true);
      return;
    }
    if (!hasEntered) return;
    setViewEntered(false);
    const raf1 = requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        setViewEntered(true);
      });
    });
    return () => cancelAnimationFrame(raf1);
  }, [view, hasEntered, reducedMotion]);

  const presentStatusesInData = useMemo(
    () =>
      STATUS_PALETTES.filter((p) =>
        (data ?? []).some((m) => getStatusCount(m, p.status) > 0)
      ),
    [data]
  );

  const layout = useMemo(() => {
    const visiblePalettes = presentStatusesInData.filter((p) => !hiddenStatuses.has(p.status));
    const activeMonths = (data ?? []).filter((m) =>
      visiblePalettes.some((p) => getStatusCount(m, p.status) > 0)
    );

    const barWidth = 22;
    const barGap = 11;
    const monthGap = 34;
    const padLeft = 36;
    const padRight = 24;
    const topPad = 28;
    const stageHeight = 122;
    const baseY = topPad + stageHeight;
    const bottomPad = 34;
    const depthX = 7;
    const depthY = 5;

    const bars: BarEntry[] = [];
    const monthLabels: Array<{
      month: string;
      centerX: number;
      startX: number;
      endX: number;
      item: MonthlyAttendanceItem;
    }> = [];
    let cursorX = padLeft;
    let maxVal = 0;
    let orderIdx = 0;

    for (const item of activeMonths) {
      const monthBars = visiblePalettes
        .map((palette) => ({
          palette,
          value: getStatusCount(item, palette.status),
        }))
        .filter((b) => b.value > 0);

      if (monthBars.length === 0) continue;

      const startX = cursorX;
      for (const b of monthBars) {
        if (b.value > maxVal) maxVal = b.value;
        bars.push({
          id: `${item.month}::${b.palette.status}`,
          month: item.month,
          palette: b.palette,
          value: b.value,
          x: cursorX,
          width: barWidth,
          orderIndex: orderIdx++,
        });
        cursorX += barWidth + barGap;
      }

      const endX = cursorX - barGap + depthX;
      monthLabels.push({
        month: item.month,
        centerX: (startX + endX) / 2,
        startX,
        endX,
        item,
      });

      cursorX += monthGap;
    }

    const totalWidth = Math.max(360, cursorX - monthGap + padRight);
    const totalHeight = baseY + bottomPad;
    const yMax = Math.max(5, Math.ceil(maxVal / 5) * 5);

    return {
      bars,
      monthLabels,
      totalWidth,
      totalHeight,
      padLeft,
      padRight,
      topPad,
      stageHeight,
      baseY,
      depthX,
      depthY,
      yMax,
    };
  }, [data, presentStatusesInData, hiddenStatuses]);

  const donutData = useMemo(() => {
    const counts = presentStatusesInData
      .filter((p) => !hiddenStatuses.has(p.status))
      .map((palette) => ({
        palette,
        value: (data ?? []).reduce((acc, m) => acc + getStatusCount(m, palette.status), 0),
      }))
      .filter((d) => d.value > 0);
    const total = counts.reduce((a, c) => a + c.value, 0);
    const radius = 56;
    const circumference = 2 * Math.PI * radius;
    const segments: Array<{
      palette: StatusPalette;
      value: number;
      pct: number;
      dashArray: string;
      dashOffset: number;
    }> = [];
    let offset = 0;
    for (const item of counts) {
      const len = total > 0 ? (item.value / total) * circumference : 0;
      segments.push({
        palette: item.palette,
        value: item.value,
        pct: total > 0 ? Math.round((item.value / total) * 1000) / 10 : 0,
        dashArray: `${len} ${circumference}`,
        dashOffset: -offset,
      });
      offset += len;
    }
    return { segments, total, radius, circumference };
  }, [data, presentStatusesInData, hiddenStatuses]);

  const trendPoints = useMemo(() => {
    const pts: Array<{ month: string; cumPct: number; working: number; present: number }> = [];
    let cumW = 0;
    let cumP = 0;
    for (const m of data ?? []) {
      if (m.workingDays === 0 && (m.errorDays ?? 0) === 0) continue;
      cumW += m.workingDays;
      cumP += m.attendedDays;
      pts.push({
        month: m.month,
        cumPct: cumW > 0 ? Math.round((cumP / cumW) * 1000) / 10 : 0,
        working: m.workingDays,
        present: m.attendedDays,
      });
    }
    return pts;
  }, [data]);

  const activeBar = useMemo(
    () => (activeBarId ? layout.bars.find((b) => b.id === activeBarId) ?? null : null),
    [activeBarId, layout.bars]
  );

  const activeMonthMeta = useMemo(
    () =>
      activeBar
        ? layout.monthLabels.find((m) => m.month === activeBar.month) ?? null
        : null,
    [activeBar, layout.monthLabels]
  );

  const activeDonutSeg = useMemo(
    () =>
      activeDonutStatus
        ? donutData.segments.find((s) => s.palette.status === activeDonutStatus) ?? null
        : null,
    [activeDonutStatus, donutData.segments]
  );

  const activeDates = useMemo(() => {
    if (!activeBar || !daily) return [] as string[];
    const prefix = monthLabelToPrefix(activeBar.month);
    if (!prefix) return [] as string[];
    return daily
      .filter((d) => d.date.startsWith(prefix) && d.status === activeBar.palette.dailyStatus)
      .map((d) => d.date)
      .sort((a, b) => a.localeCompare(b));
  }, [activeBar, daily]);

  const displayOverall = useMemo(() => {
    if (typeof overallPercentage === 'number' && Number.isFinite(overallPercentage)) {
      return overallPercentage;
    }
    const totalW = (data ?? []).reduce((a, m) => a + m.workingDays, 0);
    const totalP = (data ?? []).reduce((a, m) => a + m.attendedDays, 0);
    return totalW > 0 ? Math.round((totalP / totalW) * 10000) / 100 : 0;
  }, [overallPercentage, data]);

  if (!data || data.length === 0 || presentStatusesInData.length === 0) return null;

  const gridLines = [0, 0.25, 0.5, 0.75, 1].map((frac) => ({
    y: layout.baseY - frac * layout.stageHeight,
    label: Math.round(frac * layout.yMax),
  }));

  function toggleStatus(status: BarStatus) {
    setHiddenStatuses((prev) => {
      const next = new Set(prev);
      if (next.has(status)) next.delete(status);
      else next.add(status);
      return next;
    });
  }

  function toggleBar(id: string) {
    setHoveredBarId(null);
    setSelectedBarId((prev) => (prev === id ? null : id));
  }

  function clearSelection() {
    setHoveredBarId(null);
    setSelectedBarId(null);
  }

  function handleSaveChart() {
    const svg = svgRef.current;
    if (!svg) return;
    const serializer = new XMLSerializer();
    const svgStr = serializer.serializeToString(svg);
    const blob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = 960;
      canvas.height = 460;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.fillStyle = isDark ? '#0f172a' : '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 24, 24, canvas.width - 48, canvas.height - 48);
        const pngUrl = canvas.toDataURL('image/png');
        const a = document.createElement('a');
        a.href = pngUrl;
        a.download = 'my-attendance-summary.png';
        a.click();
      }
      URL.revokeObjectURL(url);
    };
    img.src = url;
  }

  const labelColor = isDark ? '#cbd5e1' : '#475569';
  const countColor = isDark ? '#f8fafc' : '#0f172a';
  const gridStroke = isDark ? 'rgba(148,163,184,0.16)' : 'rgba(148,163,184,0.28)';

  const viewTabs: Array<{ mode: ViewMode; label: string; Icon: typeof ChartColumn }> = [
    { mode: 'bars', label: '3D Bars', Icon: ChartColumn },
    { mode: 'donut', label: 'Donut', Icon: PieChart },
    { mode: 'trend', label: 'Trend', Icon: TrendingUp },
  ];

  const activeTrendPoint =
    activeTrendIdx !== null && trendPoints[activeTrendIdx]
      ? trendPoints[activeTrendIdx]
      : trendPoints[trendPoints.length - 1] ?? null;

  return (
    <section
      ref={sectionRef}
      aria-label="Student Attendance Summary"
      className="min-w-0 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 shadow-sm space-y-3.5"
    >
      {/* Header: Title + Segmented Views + Overall % + Save */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-0.5">
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-50">
            Student Attendance Summary
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {view === 'bars'
              ? 'Tap or hover any 3D bar to see its dates'
              : view === 'donut'
                ? 'Tap or hover any slice to inspect status share'
                : 'Cumulative percentage against the 75% target'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div
            role="tablist"
            aria-label="Chart view"
            className="inline-flex rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100/80 dark:bg-slate-800/80 p-0.5 gap-0.5"
          >
            {viewTabs.map(({ mode, label, Icon }) => {
              const active = view === mode;
              return (
                <button
                  key={mode}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setView(mode)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-all duration-200 ${
                    active
                      ? 'bg-white dark:bg-slate-900 text-indigo-700 dark:text-indigo-300 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  {label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={handleSaveChart}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-indigo-500 active:scale-[0.98] px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-all duration-150"
          >
            <Download className="h-3.5 w-3.5" />
            Save chart
          </button>

          <div className="text-right pl-1">
            <span className="text-xl sm:text-2xl font-extrabold tabular-nums text-emerald-600 dark:text-emerald-400">
              {displayOverall.toFixed(1)}%
            </span>
          </div>
        </div>
      </div>

      {/* Interactive Legend: indicates what each colour represents */}
      {view !== 'trend' && (
        <div
          role="group"
          aria-label="Attendance status legend"
          className="flex flex-wrap items-center gap-2"
        >
          {presentStatusesInData.map((p) => {
            const isHidden = hiddenStatuses.has(p.status);
            return (
              <button
                key={p.status}
                type="button"
                onClick={() => toggleStatus(p.status)}
                aria-pressed={!isHidden}
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs transition-all duration-200 active:scale-[0.97] ${
                  isHidden
                    ? 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 text-slate-400 opacity-60 line-through'
                    : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 text-slate-700 dark:text-slate-200 hover:border-indigo-300 dark:hover:border-indigo-600'
                }`}
              >
                <span
                  className="h-2.5 w-2.5 rounded-[3px] shrink-0 transition-transform duration-200"
                  style={{ backgroundColor: p.front }}
                />
                <span className="font-semibold">{p.status}</span>
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  ({p.meaning})
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Compact Stage Surface */}
      <div
        key={view}
        className="animate-chart-view rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-3"
      >
        {view === 'bars' && (
          <div className="relative w-full overflow-x-auto">
            {activeBar && activeMonthMeta && (
              <div
                role="status"
                aria-hidden="true"
                style={{
                  left: `${Math.min(82, Math.max(18, (activeMonthMeta.centerX / layout.totalWidth) * 100))}%`,
                }}
                className="pointer-events-none absolute top-1.5 z-20 -translate-x-1/2 rounded-xl border border-slate-200/90 dark:border-slate-700/90 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md px-3 py-2 shadow-lg text-[11px] min-w-[148px] transition-all duration-150"
              >
                <div className="flex items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-1 mb-1">
                  <span className="font-bold text-slate-900 dark:text-slate-50">
                    {activeMonthMeta.month}
                  </span>
                  <span className="font-bold tabular-nums text-indigo-700 dark:text-indigo-300">
                    {activeMonthMeta.item.workingDays > 0
                      ? `${Math.round((activeMonthMeta.item.attendedDays / activeMonthMeta.item.workingDays) * 1000) / 10}%`
                      : '—'}
                  </span>
                </div>
                <div className="space-y-0.5">
                  {presentStatusesInData.map((p) => {
                    const cnt = getStatusCount(activeMonthMeta.item, p.status);
                    if (cnt === 0) return null;
                    const isFocused = activeBar.palette.status === p.status;
                    return (
                      <div
                        key={p.status}
                        className={`flex items-center justify-between gap-3 rounded px-1 py-0.5 ${
                          isFocused ? 'bg-slate-100 dark:bg-slate-800 font-semibold' : ''
                        }`}
                      >
                        <span className="inline-flex items-center gap-1.5 text-slate-700 dark:text-slate-200">
                          <span
                            className="h-2 w-2 rounded-full shrink-0"
                            style={{ backgroundColor: p.front }}
                          />
                          {p.status}
                        </span>
                        <span className="tabular-nums font-bold text-slate-900 dark:text-slate-50">
                          {cnt}
                        </span>
                      </div>
                    );
                  })}
                </div>
                {activeMonthMeta.item.workingDays > 0 && (
                  <div className="mt-1.5 h-1.5 w-full rounded-full overflow-hidden flex bg-slate-100 dark:bg-slate-800">
                    {presentStatusesInData.map((p) => {
                      const cnt = getStatusCount(activeMonthMeta.item, p.status);
                      if (cnt === 0) return null;
                      return (
                        <div
                          key={p.status}
                          style={{
                            width: `${(cnt / activeMonthMeta.item.workingDays) * 100}%`,
                            backgroundColor: p.front,
                          }}
                          className="h-full"
                        />
                      );
                    })}
                  </div>
                )}
              </div>
            )}
            <svg
              ref={svgRef}
              viewBox={`0 0 ${layout.totalWidth} ${layout.totalHeight}`}
              className="w-full h-[200px] sm:h-[225px] min-w-[300px] block select-none"
              role="img"
              aria-label="3D stage attendance bar chart"
            >
              <defs>
                {STATUS_PALETTES.map((p) => (
                  <linearGradient
                    key={p.status}
                    id={`bar-grad-${p.status.replace(/\s+/g, '-')}`}
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop offset="0%" stopColor={p.top} stopOpacity="0.95" />
                    <stop offset="35%" stopColor={p.front} />
                    <stop offset="100%" stopColor={p.side} stopOpacity="0.95" />
                  </linearGradient>
                ))}
              </defs>
              {/* Shaded month highlight when hovering/focusing a bar */}
              {activeMonthMeta && (
                <rect
                  x={activeMonthMeta.startX - 8}
                  y={layout.topPad - 8}
                  width={activeMonthMeta.endX - activeMonthMeta.startX + 16}
                  height={layout.stageHeight + 16}
                  rx={8}
                  fill={isDark ? 'rgba(99, 102, 241, 0.12)' : 'rgba(99, 102, 241, 0.08)'}
                  style={{
                    transition: reducedMotion ? 'none' : 'all 180ms ease',
                  }}
                />
              )}

              {/* Faint horizontal grid lines */}
              {gridLines.map((line, i) => (
                <g key={i}>
                  <line
                    x1={layout.padLeft - 6}
                    y1={line.y}
                    x2={layout.totalWidth - layout.padRight + 8}
                    y2={line.y}
                    stroke={gridStroke}
                    strokeDasharray={i === 0 ? undefined : '4 4'}
                    strokeWidth="1"
                  />
                  <text
                    x={layout.padLeft - 12}
                    y={line.y + 3.5}
                    textAnchor="end"
                    fill={labelColor}
                    fontSize="10"
                  >
                    {line.label}
                  </text>
                </g>
              ))}

              {/* 3D Stage Floor */}
              <polygon
                points={`${layout.padLeft - 8},${layout.baseY} ${layout.totalWidth - layout.padRight + 4},${layout.baseY} ${layout.totalWidth - layout.padRight + 14},${layout.baseY + 9} ${layout.padLeft - 1},${layout.baseY + 9}`}
                fill={isDark ? 'rgba(99, 102, 241, 0.16)' : 'rgba(99, 102, 241, 0.1)'}
                stroke={isDark ? 'rgba(165, 180, 252, 0.22)' : 'rgba(99, 102, 241, 0.22)'}
                strokeWidth="1"
              />

              {/* 3D Blocks */}
              {layout.bars.map((bar) => {
                const fullH = Math.max(8, (bar.value / layout.yMax) * layout.stageHeight);
                const h = stageReady ? fullH : 0;
                const topY = layout.baseY - h;
                const dx = layout.depthX;
                const dy = layout.depthY;

                const isActive = activeBarId === bar.id;
                const isDimmed = activeBarId !== null && !isActive;
                const delayMs = reducedMotion ? 0 : bar.orderIndex * 75;

                return (
                  <g
                    key={bar.id}
                    role="button"
                    tabIndex={0}
                    aria-pressed={isActive}
                    aria-label={`${bar.month} ${bar.palette.status}: ${bar.value}`}
                    onMouseEnter={() => setHoveredBarId(bar.id)}
                    onMouseLeave={() => setHoveredBarId(null)}
                    onFocus={() => setHoveredBarId(bar.id)}
                    onBlur={() => setHoveredBarId(null)}
                    onClick={() => toggleBar(bar.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        toggleBar(bar.id);
                      }
                    }}
                    style={{
                      cursor: 'pointer',
                      opacity: isDimmed ? 0.32 : 1,
                      transform: isActive && !reducedMotion ? 'translateY(-2px)' : 'translateY(0px)',
                      transition: reducedMotion
                        ? 'none'
                        : 'opacity 200ms ease, transform 220ms cubic-bezier(0.22, 1, 0.36, 1)',
                      outline: 'none',
                    }}
                  >
                    {/* Soft glow at base */}
                    <ellipse
                      cx={bar.x + bar.width / 2 + dx * 0.4}
                      cy={layout.baseY + 3}
                      rx={isActive ? bar.width * 0.85 : bar.width * 0.7}
                      ry={isActive ? 5.5 : 4.5}
                      fill={bar.palette.glow}
                      style={{
                        opacity: stageReady ? (isActive ? 1 : 0.75) : 0,
                        transition: reducedMotion
                          ? 'none'
                          : `opacity 450ms ease ${delayMs}ms, rx 200ms ease`,
                      }}
                    />

                    {/* Animated rising 3D block */}
                    <g
                      style={{
                        transformOrigin: `${bar.x + bar.width / 2}px ${layout.baseY}px`,
                        transform: stageReady ? 'scaleY(1)' : 'scaleY(0.02)',
                        transition: reducedMotion
                          ? 'none'
                          : `transform 620ms cubic-bezier(0.22, 1, 0.36, 1) ${delayMs}ms`,
                      }}
                    >
                      <rect
                        x={bar.x}
                        y={topY}
                        width={bar.width}
                        height={h}
                        fill={`url(#bar-grad-${bar.palette.status.replace(/\s+/g, '-')})`}
                        stroke={isActive ? countColor : 'rgba(255,255,255,0.22)'}
                        strokeWidth={isActive ? 1.5 : 0.7}
                      />
                      <polygon
                        points={`${bar.x + bar.width},${topY} ${bar.x + bar.width + dx},${topY - dy} ${bar.x + bar.width + dx},${layout.baseY - dy} ${bar.x + bar.width},${layout.baseY}`}
                        fill={bar.palette.side}
                      />
                      <polygon
                        points={`${bar.x},${topY} ${bar.x + dx},${topY - dy} ${bar.x + bar.width + dx},${topY - dy} ${bar.x + bar.width},${topY}`}
                        fill={bar.palette.top}
                      />
                      <text
                        x={bar.x + bar.width / 2 + dx * 0.45}
                        y={topY - dy - 5}
                        textAnchor="middle"
                        fill={countColor}
                        fontSize="11"
                        fontWeight="700"
                        style={{
                          opacity: stageReady ? 1 : 0,
                          transition: reducedMotion ? 'none' : `opacity 350ms ease ${delayMs + 180}ms`,
                        }}
                      >
                        {bar.value}
                      </text>
                    </g>
                  </g>
                );
              })}

              {/* Month labels below stage */}
              {layout.monthLabels.map((m) => (
                <text
                  key={m.month}
                  x={m.centerX}
                  y={layout.baseY + 24}
                  textAnchor="middle"
                  fill={labelColor}
                  fontSize="11"
                  fontWeight="600"
                >
                  {m.month}
                </text>
              ))}
            </svg>
          </div>
        )}

        {view === 'donut' && (
          <div className="flex flex-col sm:flex-row items-center justify-center gap-6 py-2">
            <svg
              ref={svgRef}
              viewBox="0 0 160 160"
              className="h-[180px] w-[180px] shrink-0 select-none overflow-visible"
              role="img"
              aria-label="Attendance status share donut chart"
            >
              <circle
                cx="80"
                cy="80"
                r={donutData.radius}
                fill="none"
                stroke={gridStroke}
                strokeWidth="18"
              />
              {donutData.segments.map((seg, i) => {
                const isActive = activeDonutStatus === seg.palette.status;
                const isDimmed = activeDonutStatus !== null && !isActive;
                return (
                  <circle
                    key={seg.palette.status}
                    cx="80"
                    cy="80"
                    r={donutData.radius}
                    fill="none"
                    stroke={seg.palette.front}
                    strokeWidth={isActive ? 22 : 18}
                    strokeDasharray={stageReady ? seg.dashArray : `0 ${donutData.circumference}`}
                    strokeDashoffset={seg.dashOffset}
                    transform="rotate(-90 80 80)"
                    role="button"
                    tabIndex={0}
                    aria-label={`${seg.palette.status}: ${seg.value} days (${seg.pct}%)`}
                    onMouseEnter={() => setHoveredDonutStatus(seg.palette.status)}
                    onMouseLeave={() => setHoveredDonutStatus(null)}
                    onFocus={() => setHoveredDonutStatus(seg.palette.status)}
                    onBlur={() => setHoveredDonutStatus(null)}
                    onClick={() =>
                      setSelectedDonutStatus((prev) =>
                        prev === seg.palette.status ? null : seg.palette.status
                      )
                    }
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelectedDonutStatus((prev) =>
                          prev === seg.palette.status ? null : seg.palette.status
                        );
                      }
                    }}
                    style={{
                      cursor: 'pointer',
                      outline: 'none',
                      opacity: isDimmed ? 0.35 : 1,
                      filter: isActive ? `drop-shadow(0 0 6px ${seg.palette.glow})` : undefined,
                      transition: reducedMotion
                        ? 'none'
                        : `stroke-dasharray 700ms cubic-bezier(0.22, 1, 0.36, 1) ${i * 90}ms, stroke-width 200ms ease, opacity 200ms ease`,
                    }}
                  />
                );
              })}
              <text
                x="80"
                y="77"
                textAnchor="middle"
                fill={activeDonutSeg ? activeDonutSeg.palette.front : countColor}
                fontSize="20"
                fontWeight="800"
              >
                {activeDonutSeg ? `${activeDonutSeg.pct}%` : `${displayOverall.toFixed(1)}%`}
              </text>
              <text x="80" y="95" textAnchor="middle" fill={labelColor} fontSize="10" fontWeight="600">
                {activeDonutSeg ? activeDonutSeg.palette.status : 'Overall'}
              </text>
            </svg>

            <div className="grid grid-cols-2 gap-2.5 w-full max-w-xs text-xs">
              {donutData.segments.map((seg, i) => {
                const isActive = activeDonutStatus === seg.palette.status;
                return (
                  <button
                    key={seg.palette.status}
                    type="button"
                    onMouseEnter={() => setHoveredDonutStatus(seg.palette.status)}
                    onMouseLeave={() => setHoveredDonutStatus(null)}
                    onClick={() =>
                      setSelectedDonutStatus((prev) =>
                        prev === seg.palette.status ? null : seg.palette.status
                      )
                    }
                    style={{
                      transitionDelay: reducedMotion ? '0ms' : `${i * 45}ms`,
                    }}
                    className={`text-left rounded-xl border px-3 py-2.5 transition-all duration-200 ${
                      isActive
                        ? 'border-indigo-500 bg-indigo-50/70 dark:bg-indigo-950/40 shadow-sm -translate-y-0.5'
                        : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span
                          className="h-2.5 w-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: seg.palette.front }}
                        />
                        <span className="font-semibold text-slate-800 dark:text-slate-100 truncate">
                          {seg.palette.status}
                        </span>
                      </div>
                      <span className="text-[11px] font-bold tabular-nums text-slate-500 dark:text-slate-400">
                        {seg.pct}%
                      </span>
                    </div>
                    <p className="mt-1 tabular-nums text-slate-600 dark:text-slate-300">
                      <strong>{seg.value}</strong> days
                    </p>
                    <div className="mt-1.5 h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-[width] duration-700 ease-out"
                        style={{
                          width: stageReady ? `${seg.pct}%` : '0%',
                          backgroundColor: seg.palette.front,
                        }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {view === 'trend' && (
          <div className="space-y-2.5">
            <div className="relative w-full overflow-x-auto">
              {(() => {
                const w = Math.max(360, trendPoints.length * 95 + 60);
                const h = 195;
                const pLeft = 38;
                const pRight = 24;
                const pTop = 22;
                const pBottom = 30;
                const plotW = w - pLeft - pRight;
                const plotH = h - pTop - pBottom;
                const y75 = pTop + plotH * 0.25;
                const coords = trendPoints.map((pt, i) => ({
                  ...pt,
                  x:
                    trendPoints.length === 1
                      ? pLeft + plotW / 2
                      : pLeft + (i / (trendPoints.length - 1)) * plotW,
                  y: pTop + plotH * (1 - pt.cumPct / 100),
                }));
                const linePath = coords.map((c, i) => `${i === 0 ? 'M' : 'L'}${c.x},${c.y}`).join(' ');
                const areaPath =
                  coords.length > 1
                    ? `${linePath} L${coords[coords.length - 1].x},${pTop + plotH} L${coords[0].x},${pTop + plotH} Z`
                    : '';
                let lineLen = 0;
                for (let i = 1; i < coords.length; i++) {
                  lineLen += Math.hypot(coords[i].x - coords[i - 1].x, coords[i].y - coords[i - 1].y);
                }
                const dashTotal = Math.max(1, Math.ceil(lineLen));
                const activeCoord =
                  activeTrendIdx !== null && coords[activeTrendIdx] ? coords[activeTrendIdx] : null;

                return (
                  <>
                    {activeCoord && (
                      <div
                        role="status"
                        aria-hidden="true"
                        style={{
                          left: `${Math.min(80, Math.max(20, (activeCoord.x / w) * 100))}%`,
                        }}
                        className="pointer-events-none absolute top-1.5 z-20 -translate-x-1/2 rounded-xl border border-slate-200/90 dark:border-slate-700/90 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md px-3 py-1.5 shadow-lg text-[11px] whitespace-nowrap transition-all duration-150"
                      >
                        <span className="font-bold text-slate-900 dark:text-slate-50">
                          {activeCoord.month}
                        </span>
                        <span className="mx-1.5 text-slate-300 dark:text-slate-600">•</span>
                        <span className="font-bold tabular-nums text-indigo-700 dark:text-indigo-300">
                          {activeCoord.cumPct}%
                        </span>
                        <span className="ml-1.5 text-slate-500 dark:text-slate-400">
                          ({activeCoord.present}/{activeCoord.working}d)
                        </span>
                      </div>
                    )}
                    <svg
                      ref={svgRef}
                      viewBox={`0 0 ${w} ${h}`}
                      className="w-full h-[195px] min-w-[300px] block select-none"
                      role="img"
                      aria-label="Cumulative attendance trend chart"
                    >
                    <defs>
                      <linearGradient id="trend-area-grad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#6366f1" stopOpacity={isDark ? '0.32' : '0.22'} />
                        <stop offset="100%" stopColor="#6366f1" stopOpacity="0.01" />
                      </linearGradient>
                    </defs>

                    {[0, 25, 50, 75, 100].map((tick) => {
                      const y = pTop + plotH * (1 - tick / 100);
                      return (
                        <g key={tick}>
                          <line
                            x1={pLeft}
                            y1={y}
                            x2={w - pRight}
                            y2={y}
                            stroke={tick === 75 ? '#f43f5e' : gridStroke}
                            strokeDasharray="4 4"
                            strokeWidth={tick === 75 ? '1.3' : '1'}
                          />
                          <text x={pLeft - 8} y={y + 3.5} textAnchor="end" fill={labelColor} fontSize="10">
                            {tick}%
                          </text>
                        </g>
                      );
                    })}
                    <text
                      x={w - pRight}
                      y={y75 - 5}
                      textAnchor="end"
                      fill="#f43f5e"
                      fontSize="10"
                      fontWeight="700"
                    >
                      75% Required
                    </text>

                    {areaPath && (
                      <path
                        d={areaPath}
                        fill="url(#trend-area-grad)"
                        style={{
                          opacity: stageReady ? 1 : 0,
                          transition: reducedMotion ? 'none' : 'opacity 700ms ease 180ms',
                        }}
                      />
                    )}

                    {activeCoord && (
                      <line
                        x1={activeCoord.x}
                        y1={pTop}
                        x2={activeCoord.x}
                        y2={pTop + plotH}
                        stroke={isDark ? 'rgba(129, 140, 248, 0.4)' : 'rgba(79, 70, 229, 0.3)'}
                        strokeDasharray="3 3"
                        strokeWidth="1.2"
                      />
                    )}

                    {coords.length > 1 && (
                      <path
                        d={linePath}
                        fill="none"
                        stroke="#6366f1"
                        strokeWidth="2.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeDasharray={reducedMotion ? undefined : dashTotal}
                        className={reducedMotion ? undefined : 'animate-chart-line'}
                        style={{ '--line-len': dashTotal } as CSSProperties}
                      />
                    )}
                    {coords.map((c, i) => {
                      const isPointActive = activeTrendIdx === i;
                      return (
                        <g
                          key={c.month}
                          role="button"
                          tabIndex={0}
                          aria-label={`${c.month}: ${c.cumPct}% cumulative (${c.present} of ${c.working} working days)`}
                          onMouseEnter={() => setHoveredTrendIdx(i)}
                          onMouseLeave={() => setHoveredTrendIdx(null)}
                          onFocus={() => setHoveredTrendIdx(i)}
                          onBlur={() => setHoveredTrendIdx(null)}
                          onClick={() => setSelectedTrendIdx((prev) => (prev === i ? null : i))}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              setSelectedTrendIdx((prev) => (prev === i ? null : i));
                            }
                          }}
                          style={{
                            cursor: 'pointer',
                            outline: 'none',
                            opacity: stageReady ? 1 : 0,
                            transition: reducedMotion ? 'none' : `opacity 400ms ease ${i * 110 + 180}ms`,
                          }}
                        >
                          {isPointActive && (
                            <circle
                              cx={c.x}
                              cy={c.y}
                              r={10}
                              fill="rgba(99, 102, 241, 0.2)"
                            />
                          )}
                          <circle
                            cx={c.x}
                            cy={c.y}
                            r={isPointActive ? 6.5 : 4.5}
                            fill={c.cumPct >= 75 ? '#6366f1' : '#f43f5e'}
                            stroke="#FFFFFF"
                            strokeWidth="2"
                            style={{
                              transition: reducedMotion ? 'none' : 'r 180ms ease',
                            }}
                          />
                          <text
                            x={c.x}
                            y={c.y - 10}
                            textAnchor="middle"
                            fill={countColor}
                            fontSize="10"
                            fontWeight="700"
                          >
                            {c.cumPct}%
                          </text>
                          <text
                            x={c.x}
                            y={h - 8}
                            textAnchor="middle"
                            fill={isPointActive ? '#6366f1' : labelColor}
                            fontSize="10"
                            fontWeight={isPointActive ? '700' : '600'}
                          >
                            {c.month}
                          </text>
                        </g>
                      );
                    })}
                    </svg>
                  </>
                );
              })()}
            </div>

            {activeTrendPoint && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-xs">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-slate-900 dark:text-slate-100">
                    {activeTrendPoint.month}
                  </span>
                  <span className="text-slate-500 dark:text-slate-400">
                    {activeTrendPoint.present}/{activeTrendPoint.working} present this month
                  </span>
                </div>
                <span
                  className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                    activeTrendPoint.cumPct >= 75
                      ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                      : 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                  }`}
                >
                  {activeTrendPoint.cumPct}% cumulative
                </span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Interactive Date Readout (for 3D Bars) */}
      {view === 'bars' && (
        <div
          aria-live="polite"
          className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 px-3.5 py-2.5 text-xs space-y-1.5 transition-colors duration-200"
        >
          {activeBar ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: activeBar.palette.front }}
                  />
                  <strong className="text-slate-900 dark:text-slate-50">
                    {activeBar.month} — {activeBar.palette.status} ({activeBar.value})
                  </strong>
                </div>
                <button
                  type="button"
                  onClick={clearSelection}
                  className="text-[11px] font-semibold text-indigo-700 dark:text-indigo-300 hover:underline"
                >
                  Clear
                </button>
              </div>
              {activeDates.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {activeDates.map((d) => (
                    <span
                      key={d}
                      className="font-mono text-[11px] rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-0.5 text-slate-700 dark:text-slate-200"
                    >
                      {d}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-slate-500 dark:text-slate-400">
                  No individual date entries recorded for this status in {activeBar.month}.
                </p>
              )}
            </>
          ) : (
            <span className="text-slate-500 dark:text-slate-400">
              Tap, hover, or focus any 3D bar above to see its dates.
            </span>
          )}
        </div>
      )}

      {/* Screen-reader text summary */}
      <ul className="sr-only">
        {data.map((item) => (
          <li key={item.month}>
            {item.month}: {getStatusCount(item, 'Present')} present,{' '}
            {getStatusCount(item, 'Absent')} absent,{' '}
            {getStatusCount(item, 'Half Present')} half present,{' '}
            {getStatusCount(item, 'Error')} error.
          </li>
        ))}
      </ul>
    </section>
  );
}
