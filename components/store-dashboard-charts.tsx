"use client";

import { ArrowDownRight, ArrowUpRight, ChevronDown, Minus } from "lucide-react";
import { useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent, type MouseEvent } from "react";
import { formatCompactBaht } from "../lib/compact-baht";
import { formatDashboardMetricComparison } from "../modules/dashboard/dashboard-metric-comparison";
import { WorkspaceArtwork } from "./workspace-artwork";

export type StoreTrendMode = "threeMonths" | "day" | "week" | "month" | "year";
export type StoreTrendRow = {
  label: string;
  tooltipLabel: string;
  issued: number;
  previous: number;
  quantity: number;
  estimated?: boolean;
  pending?: boolean;
};
export type StoreTrendSeries = Record<StoreTrendMode, StoreTrendRow[]>;
export type StoreCategoryRow = { label: string; value: number; detail: string; color: string };

const previousPeriodLabels: Record<StoreTrendMode, string> = {
  threeMonths: "3 เดือนก่อนหน้า",
  day: "วันก่อน",
  week: "สัปดาห์ก่อน",
  month: "เดือนก่อน",
  year: "ปีก่อน",
};

export function StoreIssueTrend({ initialBucket, series, showValue }: { initialBucket: StoreTrendMode; series: StoreTrendSeries; showValue: boolean }) {
  const [bucket, setBucket] = useState(initialBucket);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const chartRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(720);
  const hintId = useId();

  useEffect(() => {
    if (!chartRef.current) return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry.contentRect.width > 0) setWidth(Math.round(entry.contentRect.width));
    });
    observer.observe(chartRef.current);
    return () => observer.disconnect();
  }, []);

  const rows = series[bucket];
  const previousPeriod = previousPeriodLabels[bucket];
  const comparisonLabel = bucket === "threeMonths" ? "เทียบ 3 เดือนก่อนหน้า" : `เทียบ${previousPeriod}`;
  const totals = rows.reduce((sum, row) => ({
    issued: sum.issued + row.issued,
    previous: sum.previous + row.previous,
  }), { issued: 0, previous: 0 });
  const hasData = rows.some((row) => row.issued > 0 || row.previous > 0 || row.quantity > 0);
  const hasEstimate = rows.some((row) => row.estimated);
  const visibleValue = showValue ? formatCompactBaht(totals.issued) : formatNumber(totals.issued);
  const activeIndex = hoveredIndex ?? selectedIndex;
  const activeRow = activeIndex === null ? undefined : rows[activeIndex];
  const selectedRow = selectedIndex === null ? undefined : rows[selectedIndex];
  const selectedValue = selectedRow && (showValue ? formatMoneyFull(selectedRow.issued) : formatNumber(selectedRow.issued));
  const height = width < 480 ? 210 : 252;
  const plot = { left: showValue ? 56 : 42, right: 12, top: 10, bottom: 30 };
  const plotWidth = width - plot.left - plot.right;
  const baseline = height - plot.bottom;
  const plotHeight = baseline - plot.top;
  const bucketWidth = plotWidth / Math.max(1, rows.length);
  const barWidth = Math.min(14, bucketWidth * 0.56);
  const step = axisStep(Math.max(4, ...rows.map((row) => Math.max(row.issued, row.previous))));
  const maximumCount = Math.max(1, ...rows.map((row) => row.quantity));
  const x = (index: number) => plot.left + (index + 0.5) * bucketWidth;
  const y = (value: number) => baseline - (value / (step * 4)) * plotHeight;
  const currentPath = smoothPath(rows.flatMap((row, index) => row.pending ? [] : [{ x: x(index), y: y(row.issued) }]));
  const previousPath = smoothPath(rows.map((row, index) => ({ x: x(index), y: y(row.previous) })));
  const labelCount = Math.min(width < 480 ? 4 : 7, rows.length);
  const labelIndexes = Array.from({ length: labelCount }, (_, index) =>
    Math.round((index * (rows.length - 1)) / Math.max(1, labelCount - 1)),
  );
  const activePoint = activeIndex !== null && activeRow ? { x: x(activeIndex), y: y(activeRow.issued) } : null;
  const tooltipWidth = Math.min(188, width - 8);

  function pointerIndex(event: MouseEvent<SVGSVGElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    const pointerX = (event.clientX - rect.left) * width / rect.width;
    return clamp(Math.floor((pointerX - plot.left) / bucketWidth), 0, rows.length - 1);
  }

  function handleChartKey(event: KeyboardEvent<HTMLDivElement>) {
    const nextIndex = event.key === "ArrowLeft" ? (activeIndex ?? rows.length) - 1
      : event.key === "ArrowRight" ? (activeIndex ?? -1) + 1
      : event.key === "Home" ? 0
      : event.key === "End" ? rows.length - 1
      : null;
    if (nextIndex === null && event.key !== "Escape") return;
    event.preventDefault();
    setHoveredIndex(null);
    setSelectedIndex(nextIndex === null ? null : clamp(nextIndex, 0, rows.length - 1));
  }

  return (
    <section className="dashboard-workspace-panel store-issue-trend" aria-labelledby={`${hintId}-title`}>
      <header className="dashboard-workspace-panel-heading">
        <h2 id={`${hintId}-title`}>
          <WorkspaceArtwork name="chart" placement="metric" />
          {showValue ? "มูลค่าการเบิกจ่ายสินค้า" : "จำนวนการเบิกจ่ายสินค้า"}
        </h2>
        <label className="store-issue-trend-period" data-form-field>
          <span className="sr-only" data-field-caption>รูปแบบการแสดงกราฟ</span>
          <select onChange={(event) => {
            setBucket(event.target.value as StoreTrendMode);
            setHoveredIndex(null);
            setSelectedIndex(null);
          }} value={bucket} data-form-control>
            <option value="threeMonths">3 เดือนย้อนหลัง</option>
            <option value="day">รายวัน</option>
            <option value="week">รายสัปดาห์</option>
            <option value="month">รายเดือน</option>
            <option value="year">รายปี</option>
          </select>
          <ChevronDown aria-hidden="true" size={15} />
        </label>
      </header>

      <div className="store-issue-trend-summary">
        <div className="store-issue-trend-total">
          <strong title={showValue ? formatMoneyFull(totals.issued) : undefined}>{visibleValue}</strong>
          {hasData ? <TrendChange current={totals.issued} previous={totals.previous} label={comparisonLabel} showValue={showValue} /> : null}
          {hasEstimate ? (
            <span className="store-issue-trend-estimate" title="ใช้ราคาล่าสุดสำหรับรายการที่ไม่มีราคาบันทึกในใบเบิก">
              รวมมูลค่าประมาณการ
            </span>
          ) : null}
        </div>
        <ul className="store-issue-trend-legend" aria-label="คำอธิบายกราฟ">
          <li><i data-series="current" />ช่วงที่เลือก</li>
          <li><i data-series="previous" />{previousPeriod}</li>
          <li title="แท่งใช้สเกลจำนวนใบเบิกแยกจากแกนด้านซ้าย"><i data-series="count" />จำนวนรายการที่เบิก</li>
        </ul>
      </div>

      <div
        aria-describedby={hasData ? hintId : undefined}
        aria-label={hasData ? "สำรวจกราฟการเบิกจ่าย" : undefined}
        className="store-issue-trend-plot"
        onBlur={() => setSelectedIndex(null)}
        onKeyDown={hasData ? handleChartKey : undefined}
        ref={chartRef}
        role={hasData ? "group" : undefined}
        tabIndex={hasData ? 0 : undefined}
      >
        {hasData ? <span className="sr-only" id={hintId}>ใช้ปุ่มลูกศรซ้ายและขวาเพื่อดูข้อมูลแต่ละช่วง</span> : null}
        <svg
          aria-label={showValue ? "กราฟมูลค่าการเบิกจ่ายสินค้าเปรียบเทียบช่วงก่อนหน้า" : "กราฟจำนวนที่เบิกเปรียบเทียบช่วงก่อนหน้า"}
          className="store-issue-trend-svg"
          height={height}
          onClick={(event) => {
            if (!hasData) return;
            const index = pointerIndex(event);
            setHoveredIndex(null);
            setSelectedIndex(index);
          }}
          onPointerLeave={() => setHoveredIndex(null)}
          onPointerMove={(event) => {
            if (hasData && event.pointerType === "mouse") setHoveredIndex(pointerIndex(event));
          }}
          role="img"
          viewBox={`0 0 ${width} ${height}`}
          width="100%"
        >
          {Array.from({ length: 5 }, (_, index) => {
            const value = step * index;
            const tickY = y(value);
            return (
              <g key={index}>
                <line className="store-issue-trend-gridline" x1={plot.left} x2={width - plot.right} y1={tickY} y2={tickY} />
                <text textAnchor="end" x={plot.left - 8} y={tickY + 4}>{showValue ? formatCompactBaht(value) : formatCompact(value)}</text>
              </g>
            );
          })}
          {hasData ? (
            <>
              {rows.map((row, index) => {
                const barHeight = row.quantity / maximumCount * plotHeight * 0.56;
                return row.quantity > 0 ? (
                  <rect
                    className="store-issue-trend-bar"
                    data-highlight={activeIndex !== null && Math.abs(index - activeIndex) <= 2 ? true : undefined}
                    height={barHeight}
                    key={index}
                    rx={Math.min(2, barWidth / 2)}
                    width={barWidth}
                    x={x(index) - barWidth / 2}
                    y={baseline - barHeight}
                  />
                ) : null;
              })}
              <path className="store-issue-trend-line" data-series="previous" d={previousPath} />
              <path className="store-issue-trend-line" data-series="current" d={currentPath} />
              {activePoint && !activeRow?.pending ? (
                <g aria-hidden="true">
                  <line className="store-issue-trend-guide" strokeDasharray="3 4" x1={activePoint.x} x2={activePoint.x} y1={activePoint.y} y2={baseline} />
                  <circle className="store-issue-trend-dot" cx={activePoint.x} cy={activePoint.y} r="4.5" />
                </g>
              ) : null}
            </>
          ) : null}
          {labelIndexes.map((index) => (
            <text key={index} textAnchor={index === 0 ? "start" : index === rows.length - 1 ? "end" : "middle"} x={x(index)} y={height - 9}>
              {rows[index].label}
            </text>
          ))}
        </svg>
        {activeRow && activePoint ? (
          <div
            aria-hidden="true"
            className="store-issue-trend-tooltip"
            style={{
              left: clamp(activePoint.x < width / 2 ? activePoint.x + 8 : activePoint.x - tooltipWidth - 8, 4, width - tooltipWidth - 4),
              top: activePoint.y < 104 ? activePoint.y + 10 : activePoint.y - 94,
              width: tooltipWidth,
            }}
          >
            <span>{activeRow.tooltipLabel}</span>
            {activeRow.pending ? <span>ยังไม่ถึงช่วงนี้</span> : (
              <>
                <div>
                  <strong>{showValue ? formatMoneyFull(activeRow.issued) : formatNumber(activeRow.issued)}</strong>
                  <TrendChange current={activeRow.issued} previous={activeRow.previous} label={comparisonLabel} showValue={showValue} compact />
                </div>
                <span>{formatNumber(activeRow.quantity)} ใบเบิก</span>
              </>
            )}
          </div>
        ) : null}
        {!hasData ? <p className="store-issue-trend-empty">ยังไม่มีข้อมูลการเบิกจ่ายในช่วงที่เลือก</p> : null}
        <span aria-live="polite" className="sr-only">
          {selectedRow?.tooltipLabel}
          {selectedRow && (selectedRow.pending ? " ยังไม่ถึงช่วงนี้" : ` ${selectedValue} ${selectedRow.quantity} ใบเบิก`)}
        </span>
      </div>
    </section>
  );
}

function TrendChange({ current, previous, label, showValue, compact }: { current: number; previous: number; label: string; showValue: boolean; compact?: boolean }) {
  const fromZero = showValue && previous === 0 && current !== 0;
  const change = formatDashboardMetricComparison({
    current,
    previous,
    label: fromZero ? `${label} (จาก 0)` : label,
    currency: showValue ? "THB" : undefined,
    display: fromZero ? "amount" : undefined,
  });
  const Icon = change.direction === "up" ? ArrowUpRight : change.direction === "down" ? ArrowDownRight : Minus;
  return (
    <span className="store-issue-trend-comparison" data-direction={change.direction} title={compact ? change.label : undefined}>
      <strong><Icon aria-hidden="true" size={14} />{change.value}</strong>
      {compact ? null : <span>{change.label}</span>}
    </span>
  );
}

export function StoreCategoryDonut({ rows, total, showValue }: { rows: StoreCategoryRow[]; total: number; showValue: boolean }) {
  if (!rows.length || total <= 0) return <ChartEmpty text="ยังไม่มี Stock สำหรับแสดงสัดส่วน" />;

  let offset = 0;
  return (
    <div className="grid items-center gap-5">
      <div className="relative mx-auto aspect-square w-full max-w-[18rem]">
        <svg aria-label="สัดส่วน Stock แยกตามประเภท" className="size-full -rotate-90" role="img" viewBox="0 0 120 120">
          <circle cx="60" cy="60" fill="none" r="45" stroke="var(--soft)" strokeWidth="18" />
          {rows.map((row) => {
            const percentage = (row.value / total) * 100;
            const currentOffset = offset;
            offset += percentage;
            return <circle cx="60" cy="60" fill="none" key={row.label} pathLength="100" r="45" stroke={row.color} strokeDasharray={`${percentage} ${100 - percentage}`} strokeDashoffset={-currentOffset} strokeWidth="18" />;
          })}
        </svg>
        <div className="absolute inset-0 grid place-content-center text-center">
          <b className="text-3xl font-black sm:text-4xl">{showValue ? formatMoney(total) : formatCompact(total)}</b>
          <span className="mt-1 text-sm font-semibold text-[var(--muted)] sm:text-base">{showValue ? "มูลค่ารวม" : "จำนวนรวม"}</span>
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {rows.map((row) => <div className="grid grid-cols-[10px_minmax(0,1fr)] gap-x-2" key={row.label}>
          <i className="mt-1.5 size-2.5 rounded-full" style={{ backgroundColor: row.color } as CSSProperties} />
          <div className="min-w-0"><p className="truncate text-sm font-extrabold">{row.label}</p><p className="text-xs text-[var(--muted)]">{row.detail} · {formatPercent(row.value / total)}</p></div>
        </div>)}
      </div>
    </div>
  );
}

function smoothPath(points: Array<{ x: number; y: number }>) {
  if (!points.length) return "";
  if (points.length === 1) return `M ${pathCoordinate(points[0].x)} ${pathCoordinate(points[0].y)}`;
  return points.slice(0, -1).reduce((path, point, index) => {
    const previous = points[index - 1] ?? point;
    const next = points[index + 1];
    const afterNext = points[index + 2] ?? next;
    const minimumY = Math.min(point.y, next.y);
    const maximumY = Math.max(point.y, next.y);
    const control1X = point.x + (next.x - previous.x) / 4;
    const control1Y = clamp(point.y + (next.y - previous.y) / 4, minimumY, maximumY);
    const control2X = next.x - (afterNext.x - point.x) / 4;
    const control2Y = clamp(next.y - (afterNext.y - point.y) / 4, minimumY, maximumY);
    return `${path} C ${pathCoordinate(control1X)} ${pathCoordinate(control1Y)}, ${pathCoordinate(control2X)} ${pathCoordinate(control2Y)}, ${pathCoordinate(next.x)} ${pathCoordinate(next.y)}`;
  }, `M ${pathCoordinate(points[0].x)} ${pathCoordinate(points[0].y)}`);
}
function pathCoordinate(value: number) { return Number(value.toFixed(3)); }
function clamp(value: number, minimum: number, maximum: number) { return Math.max(minimum, Math.min(maximum, value)); }
function axisStep(maximum: number) {
  const target = maximum / 4;
  const magnitude = 10 ** Math.floor(Math.log10(target));
  const step = [1, 2, 2.5, 5, 10].find((value) => value * magnitude >= target) ?? 10;
  return step * magnitude;
}
function ChartEmpty({ text }: { text: string }) { return <div className="grid min-h-64 place-items-center rounded-2xl bg-[var(--soft)] text-center text-sm font-semibold text-[var(--muted)]">{text}</div>; }
function formatCompact(value: number) { return new Intl.NumberFormat("th-TH", { notation: "compact", maximumFractionDigits: 1 }).format(value); }
function formatMoney(value: number) { return `฿${new Intl.NumberFormat("th-TH", { notation: "compact", maximumFractionDigits: 1 }).format(value)}`; }
function formatMoneyFull(value: number) { return `฿${new Intl.NumberFormat("th-TH", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(value)}`; }
function formatNumber(value: number) { return new Intl.NumberFormat("th-TH", { maximumFractionDigits: 2 }).format(value); }
function formatPercent(value: number) { return new Intl.NumberFormat("th-TH", { style: "percent", maximumFractionDigits: 1 }).format(value); }
