'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useTheme } from 'next-themes';
import { ArrowLeft, Download } from 'lucide-react';
import type * as EChartsTypes from 'echarts';
import type { DailyAttendanceItem, MonthlyAttendanceItem } from '@/app/api/attendance/lookup/route';

type ViewMode = 'bars' | 'donut' | 'trend';
type SeriesKey = 'workingDays' | 'attendedDays' | 'absentDays' | 'halfPresentDays' | 'errorDays';

interface SeriesConfig {
  key: SeriesKey;
  label: string;
  color: string;
  topColor: string;
}

const SERIES: SeriesConfig[] = [
  { key: 'workingDays', label: 'Working Days', color: '#64748b', topColor: '#94a3b8' },
  { key: 'attendedDays', label: 'Present', color: '#4ade80', topColor: '#86efac' },
  { key: 'absentDays', label: 'Absent', color: '#fb7185', topColor: '#fda4af' },
  { key: 'halfPresentDays', label: 'Half Present', color: '#fbbf24', topColor: '#fde68a' },
  { key: 'errorDays', label: 'Error', color: '#c084fc', topColor: '#d8b4fe' },
];

const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function getMonthSeriesValue(item: MonthlyAttendanceItem, key: SeriesKey): number {
  switch (key) {
    case 'workingDays':
      return item.workingDays;
    case 'attendedDays':
      return item.attendedDays;
    case 'absentDays':
      return typeof item.absentDays === 'number'
        ? item.absentDays
        : Math.max(0, item.workingDays - item.attendedDays);
    case 'halfPresentDays':
      return typeof item.halfPresentDays === 'number' ? item.halfPresentDays : 0;
    case 'errorDays':
      return typeof item.errorDays === 'number' ? item.errorDays : 0;
  }
}

function monthLabelToPrefix(label: string): string | null {
  const parts = label.trim().split(/\s+/);
  if (parts.length !== 2) return null;
  const mIdx = MONTHS_SHORT.findIndex((m) => m.toLowerCase() === parts[0].slice(0, 3).toLowerCase());
  if (mIdx < 0) return null;
  return `${parts[1]}-${String(mIdx + 1).padStart(2, '0')}`;
}

function buildCumulativeTrend(data: MonthlyAttendanceItem[]): Array<number | null> {
  const result: Array<number | null> = [];
  let cumWorking = 0;
  let cumPresent = 0;
  for (const m of data) {
    cumWorking += m.workingDays;
    cumPresent += m.attendedDays;
    if (m.workingDays === 0 && (m.errorDays ?? 0) === 0) {
      result.push(null);
    } else {
      result.push(cumWorking > 0 ? Math.round((cumPresent / cumWorking) * 10000) / 100 : 0);
    }
  }
  return result;
}

export function MonthlyChart({
  data,
  daily,
}: {
  data: MonthlyAttendanceItem[];
  daily?: DailyAttendanceItem[];
}) {
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === 'dark';

  const sectionRef = useRef<HTMLElement | null>(null);
  const chartContainerRef = useRef<HTMLDivElement | null>(null);
  const chartInstanceRef = useRef<EChartsTypes.ECharts | null>(null);
  const echartsRef = useRef<typeof EChartsTypes | null>(null);

  const [view, setView] = useState<ViewMode>('bars');
  const [drillMonth, setDrillMonth] = useState<string | null>(null);
  const [hiddenSeries, setHiddenSeries] = useState<Set<SeriesKey>>(new Set());
  const [reducedMotion] = useState(() => {
    if (typeof window !== 'undefined') {
      return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    }
    return false;
  });
  const [hasEntered, setHasEntered] = useState(() => {
    if (typeof window !== 'undefined') {
      return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    }
    return false;
  });
  const [chartReady, setChartReady] = useState(false);

  // Trigger bar entrance animation when scrolled into view
  useEffect(() => {
    if (hasEntered) return;
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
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
  }, [hasEntered]);

  // Dynamically load Apache ECharts only on this page
  useEffect(() => {
    let cancelled = false;
    let resizeObserver: ResizeObserver | null = null;

    async function initChart() {
      const el = chartContainerRef.current;
      if (!el) return;
      const echartsMod = await import('echarts');
      if (cancelled || !chartContainerRef.current) return;

      echartsRef.current = echartsMod;
      const instance = echartsMod.init(chartContainerRef.current);
      chartInstanceRef.current = instance;

      instance.on('click', (params: { name?: string }) => {
        if (params.name && data.some((d) => d.month === params.name)) {
          setDrillMonth(params.name);
        }
      });

      if (typeof ResizeObserver !== 'undefined') {
        resizeObserver = new ResizeObserver(() => {
          instance.resize();
        });
        resizeObserver.observe(chartContainerRef.current);
      }

      setChartReady(true);
    }

    initChart();

    return () => {
      cancelled = true;
      resizeObserver?.disconnect();
      chartInstanceRef.current?.dispose();
      chartInstanceRef.current = null;
    };
  }, [data]);

  const cumulativeTrend = useMemo(() => buildCumulativeTrend(data), [data]);

  const drillItem = useMemo(
    () => (drillMonth ? data.find((d) => d.month === drillMonth) ?? null : null),
    [data, drillMonth]
  );

  const drillDates = useMemo(() => {
    if (!drillMonth || !daily) return { absent: [] as string[], error: [] as string[] };
    const prefix = monthLabelToPrefix(drillMonth);
    if (!prefix) return { absent: [], error: [] };
    const monthRows = daily
      .filter((d) => d.date.startsWith(prefix))
      .sort((a, b) => a.date.localeCompare(b.date));
    return {
      absent: monthRows.filter((d) => d.status === 'Absent').map((d) => d.date),
      error: monthRows.filter((d) => d.status === 'Error').map((d) => d.date),
    };
  }, [drillMonth, daily]);

  // Build and apply ECharts option
  useEffect(() => {
    const instance = chartInstanceRef.current;
    const echartsMod = echartsRef.current;
    if (!chartReady || !instance || !echartsMod || !data || data.length === 0) return;

    const textColor = isDark ? '#cbd5e1' : '#475569';
    const titleColor = isDark ? '#f8fafc' : '#0f172a';
    const gridColor = isDark ? 'rgba(148,163,184,0.14)' : 'rgba(148,163,184,0.28)';
    const tooltipBg = isDark ? '#0f172a' : '#ffffff';
    const tooltipBorder = isDark ? '#334155' : '#e2e8f0';
    const animEnabled = !reducedMotion && hasEntered;

    const legendSelected: Record<string, boolean> = {};
    for (const s of SERIES) {
      legendSelected[s.label] = !hiddenSeries.has(s.key);
    }

    const activeView: ViewMode = drillItem ? 'donut' : view;

    if (activeView === 'donut') {
      const targetItems = drillItem ? [drillItem] : data;
      const totalWorking = targetItems.reduce((a, m) => a + m.workingDays, 0);
      const totalPresent = targetItems.reduce((a, m) => a + getMonthSeriesValue(m, 'attendedDays'), 0);
      const totalAbsent = targetItems.reduce((a, m) => a + getMonthSeriesValue(m, 'absentDays'), 0);
      const totalHalf = targetItems.reduce((a, m) => a + getMonthSeriesValue(m, 'halfPresentDays'), 0);
      const totalError = targetItems.reduce((a, m) => a + getMonthSeriesValue(m, 'errorDays'), 0);
      const pct = totalWorking > 0 ? Math.round((totalPresent / totalWorking) * 1000) / 10 : 0;

      const donutSeriesData = [
        { name: 'Present', value: totalPresent, itemStyle: { color: '#4ade80' } },
        { name: 'Absent', value: totalAbsent, itemStyle: { color: '#fb7185' } },
        { name: 'Half Present', value: totalHalf, itemStyle: { color: '#fbbf24' } },
        { name: 'Error', value: totalError, itemStyle: { color: '#c084fc' } },
      ].filter((d) => {
        const cfg = SERIES.find((s) => s.label === d.name);
        return !cfg || !hiddenSeries.has(cfg.key);
      });

      instance.setOption(
        {
          animation: animEnabled,
          animationDuration: animEnabled ? 600 : 0,
          legend: { show: false, selected: legendSelected },
          tooltip: {
            trigger: 'item',
            backgroundColor: tooltipBg,
            borderColor: tooltipBorder,
            textStyle: { color: titleColor, fontSize: 12 },
            extraCssText:
              'box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.18); border-radius: 12px;',
            formatter: '{b}: <strong>{c}</strong> ({d}%)',
          },
          series: [
            {
              name: drillItem ? drillItem.month : 'Attendance Share',
              type: 'pie',
              radius: ['52%', '78%'],
              center: ['50%', '52%'],
              universalTransition: !reducedMotion,
              itemStyle: {
                borderRadius: 6,
                borderColor: isDark ? '#0f172a' : '#ffffff',
                borderWidth: 2,
              },
              label: {
                show: true,
                position: 'center',
                formatter: `${pct.toFixed(1)}%\n{sub|${drillItem ? drillItem.month : 'Overall'}}`,
                fontSize: 24,
                fontWeight: 700,
                color: titleColor,
                rich: {
                  sub: {
                    fontSize: 11,
                    fontWeight: 500,
                    color: textColor,
                    padding: [4, 0, 0, 0],
                  },
                },
              },
              data: donutSeriesData,
            },
          ],
        },
        true
      );
      return;
    }

    if (activeView === 'trend') {
      instance.setOption(
        {
          animation: animEnabled,
          animationDuration: animEnabled ? 650 : 0,
          legend: { show: false },
          grid: { left: 44, right: 20, top: 28, bottom: 32 },
          tooltip: {
            trigger: 'axis',
            axisPointer: {
              type: 'shadow',
              shadowStyle: {
                color: isDark ? 'rgba(99,102,241,0.12)' : 'rgba(99,102,241,0.08)',
              },
            },
            backgroundColor: tooltipBg,
            borderColor: tooltipBorder,
            textStyle: { color: titleColor, fontSize: 12 },
            extraCssText:
              'box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.18); border-radius: 12px;',
            formatter: (params: unknown) => {
              const list = Array.isArray(params) ? params : [params];
              const first = list[0] as { dataIndex?: number; name?: string } | undefined;
              const idx = first?.dataIndex ?? 0;
              const item = data[idx];
              if (!item) return '';
              const cumPct = cumulativeTrend[idx];
              return [
                `<strong>${item.month}</strong>`,
                `Cumulative: <strong>${cumPct !== null ? `${cumPct}%` : 'No data'}</strong>`,
                `Working Days: <strong>${item.workingDays}</strong>`,
                `Present: <strong>${item.attendedDays}</strong>`,
                `Absent: <strong>${getMonthSeriesValue(item, 'absentDays')}</strong>`,
                `Half Present: <strong>${getMonthSeriesValue(item, 'halfPresentDays')}</strong>`,
                `Error: <strong>${getMonthSeriesValue(item, 'errorDays')}</strong>`,
              ].join('<br/>');
            },
          },
          xAxis: {
            type: 'category',
            data: data.map((d) => d.month),
            axisLabel: { color: textColor, fontSize: 11 },
            axisLine: { lineStyle: { color: gridColor } },
          },
          yAxis: {
            type: 'value',
            min: 0,
            max: 100,
            axisLabel: { color: textColor, fontSize: 11, formatter: '{value}%' },
            splitLine: { lineStyle: { color: gridColor, type: 'dashed' } },
          },
          series: [
            {
              name: 'Cumulative Attendance',
              type: 'line',
              smooth: true,
              universalTransition: !reducedMotion,
              symbol: 'circle',
              symbolSize: 8,
              itemStyle: { color: '#6366f1' },
              lineStyle: { width: 3, color: '#6366f1' },
              areaStyle: {
                color: new echartsMod.graphic.LinearGradient(0, 0, 0, 1, [
                  { offset: 0, color: 'rgba(99, 102, 241, 0.28)' },
                  { offset: 1, color: 'rgba(99, 102, 241, 0.02)' },
                ]),
              },
              markLine: {
                silent: true,
                symbol: 'none',
                lineStyle: { color: '#fb7185', type: 'dashed', width: 1.5 },
                label: {
                  formatter: '75% Required',
                  color: '#fb7185',
                  fontSize: 11,
                  position: 'insideEndTop',
                },
                data: [{ yAxis: 75 }],
              },
              data: cumulativeTrend,
            },
          ],
        },
        true
      );
      return;
    }

    // Default: Grouped Bars view
    instance.setOption(
      {
        animation: animEnabled,
        animationDuration: animEnabled ? 700 : 0,
        animationDelay: animEnabled ? (idx: number) => idx * 90 : 0,
        legend: { show: false, selected: legendSelected },
        grid: { left: 36, right: 16, top: 24, bottom: 32 },
        tooltip: {
          trigger: 'axis',
          axisPointer: {
            type: 'shadow',
            shadowStyle: {
              color: isDark ? 'rgba(148,163,184,0.12)' : 'rgba(99,102,241,0.08)',
            },
          },
          backgroundColor: tooltipBg,
          borderColor: tooltipBorder,
          textStyle: { color: titleColor, fontSize: 12 },
          extraCssText:
            'box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.18); border-radius: 12px;',
          formatter: (params: unknown) => {
            const list = Array.isArray(params) ? params : [params];
            const first = list[0] as { dataIndex?: number } | undefined;
            const item = data[first?.dataIndex ?? 0];
            if (!item) return '';
            return [
              `<strong>${item.month}</strong>`,
              ...SERIES.map(
                (s) =>
                  `<span style="display:inline-block;width:8px;height:8px;border-radius:50%;background:${s.color};margin-right:6px;"></span>${s.label}: <strong>${getMonthSeriesValue(item, s.key)}</strong>`
              ),
            ].join('<br/>');
          },
        },
        xAxis: {
          type: 'category',
          data: data.map((d) => d.month),
          axisLabel: { color: textColor, fontSize: 11 },
          axisLine: { lineStyle: { color: gridColor } },
        },
        yAxis: {
          type: 'value',
          minInterval: 1,
          axisLabel: { color: textColor, fontSize: 11 },
          splitLine: { lineStyle: { color: gridColor, type: 'dashed' } },
        },
        series: SERIES.map((s) => ({
          name: s.label,
          type: 'bar',
          barMaxWidth: 16,
          barGap: '20%',
          universalTransition: !reducedMotion,
          itemStyle: {
            borderRadius: [4, 4, 0, 0],
            color: new echartsMod.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: s.topColor },
              { offset: 1, color: s.color },
            ]),
          },
          data: data.map((item) => {
            const isEmptyMonth = item.workingDays === 0 && (item.errorDays ?? 0) === 0;
            if (isEmptyMonth) return null;
            const val = getMonthSeriesValue(item, s.key);
            return hasEntered ? val : 0;
          }),
        })),
      },
      true
    );
  }, [chartReady, data, view, drillItem, hiddenSeries, isDark, reducedMotion, hasEntered, cumulativeTrend]);

  if (!data || data.length === 0) return null;

  function toggleSeries(key: SeriesKey, label: string) {
    setHiddenSeries((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
    chartInstanceRef.current?.dispatchAction({
      type: 'legendToggleSelect',
      name: label,
    });
  }

  function handleSaveChart() {
    const instance = chartInstanceRef.current;
    if (!instance) return;
    const url = instance.getDataURL({
      type: 'png',
      pixelRatio: 2,
      backgroundColor: isDark ? '#0f172a' : '#ffffff',
    });
    const a = document.createElement('a');
    a.href = url;
    a.download = 'sbtet-attendance-summary.png';
    a.click();
  }

  const legendItems = view === 'donut' || drillItem
    ? SERIES.filter((s) => s.key !== 'workingDays')
    : view === 'bars'
      ? SERIES
      : [];

  return (
    <section
      ref={sectionRef}
      aria-label="Student Attendance Summary"
      className="min-w-0 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-sm space-y-4"
    >
      {/* Header + Segmented View Control + Save Chart */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-0.5">
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-50">
            Student Attendance Summary
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {drillItem
              ? `${drillItem.month} breakdown`
              : 'Tap any month bar to view its breakdown, or switch views'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {drillItem ? (
            <button
              type="button"
              onClick={() => setDrillMonth(null)}
              className="inline-flex items-center gap-1.5 min-h-[36px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:border-indigo-500 transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back
            </button>
          ) : (
            <div
              role="tablist"
              aria-label="Chart view"
              className="inline-flex rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100/80 dark:bg-slate-800/80 p-1"
            >
              {(['bars', 'donut', 'trend'] as ViewMode[]).map((mode) => {
                const active = view === mode;
                const label = mode === 'bars' ? 'Bars' : mode === 'donut' ? 'Donut' : 'Trend';
                return (
                  <button
                    key={mode}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setView(mode)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                      active
                        ? 'bg-white dark:bg-slate-900 text-indigo-700 dark:text-indigo-300 shadow-sm'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          )}

          <button
            type="button"
            onClick={handleSaveChart}
            className="inline-flex items-center gap-1.5 min-h-[36px] rounded-xl border border-slate-200 dark:border-slate-700 hover:border-indigo-500 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors"
          >
            <Download className="h-3.5 w-3.5" />
            Save chart
          </button>
        </div>
      </div>

      {/* Interactive Wrapping Legend */}
      {legendItems.length > 0 && (
        <div
          role="group"
          aria-label="Chart series legend"
          className="flex flex-wrap items-center gap-2"
        >
          {legendItems.map((s) => {
            const isHidden = hiddenSeries.has(s.key);
            return (
              <button
                key={s.key}
                type="button"
                onClick={() => toggleSeries(s.key, s.label)}
                aria-pressed={!isHidden}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-opacity ${
                  isHidden
                    ? 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 text-slate-400 dark:text-slate-500 opacity-60 line-through'
                    : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 text-slate-700 dark:text-slate-200 hover:border-slate-300 dark:hover:border-slate-600'
                }`}
              >
                <span
                  className="h-2.5 w-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: s.color }}
                />
                <span>{s.label}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* ECharts Canvas Container (responsive, no horizontal overflow) */}
      <div className="w-full min-w-0 overflow-hidden">
        <div
          ref={chartContainerRef}
          className="w-full h-[270px] sm:h-[310px]"
          aria-label="Interactive attendance chart"
        />
      </div>

      {/* Month Drilldown Absent & Error Dates */}
      {drillItem && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 p-4 space-y-2.5 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <strong className="text-slate-900 dark:text-slate-50">
              {drillItem.month} — Absent &amp; Error Dates
            </strong>
            <span className="text-slate-500 dark:text-slate-400 tabular-nums">
              {drillItem.attendedDays} present / {drillItem.workingDays} working days
            </span>
          </div>

          {drillDates.absent.length === 0 && drillDates.error.length === 0 ? (
            <p className="text-slate-600 dark:text-slate-400">
              No absent or error dates recorded for {drillItem.month}.
            </p>
          ) : (
            <div className="space-y-2">
              {drillDates.absent.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-semibold text-rose-700 dark:text-rose-300 mr-1">
                    Absent ({drillDates.absent.length}):
                  </span>
                  {drillDates.absent.map((d) => (
                    <span
                      key={d}
                      className="font-mono text-[11px] rounded border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 px-1.5 py-0.5 text-rose-800 dark:text-rose-200"
                    >
                      {d}
                    </span>
                  ))}
                </div>
              )}

              {drillDates.error.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-semibold text-purple-700 dark:text-purple-300 mr-1">
                    Error ({drillDates.error.length}):
                  </span>
                  {drillDates.error.map((d) => (
                    <span
                      key={d}
                      className="font-mono text-[11px] rounded border border-purple-200 dark:border-purple-900 bg-purple-50 dark:bg-purple-950/40 px-1.5 py-0.5 text-purple-800 dark:text-purple-200"
                    >
                      {d}
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Accessible month buttons & screen-reader summary */}
      <div className="flex flex-wrap items-center gap-1.5 pt-1">
        <span className="text-[11px] text-slate-500 dark:text-slate-400 mr-1">
          Inspect month:
        </span>
        {data.map((item) => (
          <button
            key={item.month}
            type="button"
            onClick={() => setDrillMonth(item.month)}
            className={`rounded-lg border px-2 py-1 text-[11px] font-medium transition-colors ${
              drillMonth === item.month
                ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300'
                : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-indigo-400'
            }`}
          >
            {item.month}
          </button>
        ))}
      </div>

      <ul className="sr-only">
        {data.map((item) => (
          <li key={item.month}>
            {item.month}: {item.workingDays} working days, {item.attendedDays} present,{' '}
            {getMonthSeriesValue(item, 'absentDays')} absent,{' '}
            {getMonthSeriesValue(item, 'halfPresentDays')} half present,{' '}
            {getMonthSeriesValue(item, 'errorDays')} error.
          </li>
        ))}
      </ul>
    </section>
  );
}
