"use client";

import { ChevronDown } from "lucide-react";
import { useId, useState, type CSSProperties } from "react";
import { WorkspaceArtwork } from "../../components/workspace-artwork";
import { BANGKOK_TIME_ZONE } from "../../lib/date-time/bangkok-time";
import { WorkStatus, statusLabels } from "../../modules/cm-work/cm-work-types";
import { dashboardStatusColors, type MonthlyTrendRow } from "../../modules/dashboard/dashboard-chart-data";

const stackOrder = [
  WorkStatus.CLOSED,
  WorkStatus.CLAIMED,
  WorkStatus.IN_PROGRESS,
  WorkStatus.WAITING_TO_CLAIM,
  WorkStatus.WAITING_TO_CLOSE,
  WorkStatus.RETURNED_FOR_CORRECTION,
  WorkStatus.BACKLOG_SHUTDOWN,
  WorkStatus.CANCELED,
];

const newSeries = { status: WorkStatus.NEW, label: statusLabels.NEW, color: dashboardStatusColors.NEW };
const otherSeries = { status: "OTHER", label: "สถานะอื่น", color: "#b0a7a0" };
const stackSeries = stackOrder.map((status) => ({
  status,
  label: statusLabels[status],
  color: dashboardStatusColors[status],
}));
const plotWidth = 600;
const baseline = 200;
const thaiDateLocale = "th-TH-u-ca-buddhist-nu-latn";
const shortMonth = new Intl.DateTimeFormat(thaiDateLocale, { month: "short", timeZone: BANGKOK_TIME_ZONE });
const summaryMonth = new Intl.DateTimeFormat(thaiDateLocale, { month: "short", year: "numeric", timeZone: BANGKOK_TIME_ZONE });
const fullMonth = new Intl.DateTimeFormat(thaiDateLocale, { month: "long", year: "numeric", timeZone: BANGKOK_TIME_ZONE });
const number = new Intl.NumberFormat("th-TH");

function buildMonth(row: MonthlyTrendRow) {
  const date = new Date(`${row.key}-01T00:00:00Z`);
  const newCount = row.statusCounts?.[WorkStatus.NEW] ?? 0;
  const segments = stackSeries.map((series) => ({
    ...series,
    count: row.statusCounts?.[series.status] ?? 0,
  })).filter(({ count }) => count > 0);
  const knownFollowUps = segments.reduce((sum, { count }) => sum + count, 0);
  const otherCount = Math.max(0, row.total - knownFollowUps - newCount);
  const allSegments = otherCount > 0 ? [...segments, { ...otherSeries, count: otherCount }] : segments;

  const followUps = knownFollowUps + otherCount;
  return {
    key: row.key,
    month: shortMonth.format(date),
    summary: summaryMonth.format(date),
    title: fullMonth.format(date),
    total: followUps + newCount,
    followUps,
    newCount,
    segments: allSegments,
    details: newCount > 0 ? [...allSegments, { ...newSeries, count: newCount }] : allSegments,
  };
}

function getAxisStep(maximum: number) {
  const target = Math.max(1, maximum / 4);
  const magnitude = 10 ** Math.floor(Math.log10(target));
  const step = [1, 1.5, 2, 2.5, 3, 4, 5, 7.5, 10].find((candidate) => candidate * magnitude >= target) ?? 10;
  return Math.ceil(step * magnitude);
}

export function CmMonthlyTrend({ rows }: { rows: MonthlyTrendRow[] }) {
  const id = useId();
  const [period, setPeriod] = useState(rows.length);
  const [selectedKey, setSelectedKey] = useState<string>();
  const [hoveredKey, setHoveredKey] = useState<string>();
  const availableMonths = rows.map(buildMonth);
  const shownMonths = Math.min(period, rows.length);
  const months = availableMonths.slice(-shownMonths);
  const periods = Array.from(new Set([1, Math.min(3, rows.length), rows.length])).filter((value) => value > 0);
  const activeMonth = months.find(({ key }) => key === (hoveredKey ?? selectedKey));
  const summary = activeMonth ?? months.at(-1);
  const hasData = months.some(({ total }) => total > 0);
  const legend = [...stackSeries, otherSeries].filter(({ status }) =>
    availableMonths.some(({ segments }) => segments.some((segment) => segment.status === status)),
  );
  const slot = plotWidth / Math.max(1, months.length);
  const barWidth = Math.min(62, slot * 0.56);
  const step = getAxisStep(Math.max(0, ...months.map(({ followUps, newCount }) => Math.max(followUps, newCount))));
  const ticks = [4, 3, 2, 1, 0].map((multiple) => multiple * step);
  const x = (index: number) => (index + 0.5) * slot;
  const y = (value: number) => baseline - (value / (4 * step)) * baseline;
  const activeIndex = activeMonth ? months.indexOf(activeMonth) : -1;
  const tooltipAnchor = (x(activeIndex) / plotWidth) * 100;
  const tooltipOffset = tooltipAnchor < 50 ? "+ 0.65rem" : "- var(--cm-monthly-tooltip-width) - 0.65rem";

  return (
    <section className="dashboard-workspace-panel cm-monthly-trend" aria-labelledby={`${id}-title`} style={{ "--cm-monthly-new": newSeries.color } as CSSProperties}>
      <header className="dashboard-workspace-panel-heading">
        <h2 id={`${id}-title`}><WorkspaceArtwork name="chart" placement="metric" />แนวโน้มงานซ่อมรายเดือน</h2>
        {shownMonths > 0 ? (
          <label className="cm-monthly-period" data-form-field>
            <span className="sr-only" data-field-caption>ช่วงเวลาของกราฟแนวโน้มงานซ่อม</span>
            <select disabled={periods.length < 2} value={shownMonths} onChange={(event) => {
              setPeriod(Number(event.target.value));
              setSelectedKey(undefined);
              setHoveredKey(undefined);
            }} data-form-control>
              {periods.map((months) => <option key={months} value={months}>{months} เดือน</option>)}
            </select>
            <ChevronDown aria-hidden="true" size={15} />
          </label>
        ) : null}
      </header>

      {summary ? (
        <div className="cm-monthly-header">
          <dl className="cm-monthly-summary" aria-label={`สรุป${summary.title}`}>
            <div><dt className="sr-only">เดือน</dt><dd>{summary.summary}</dd></div>
            <div><dt>งานต่อเนื่อง</dt><dd>{number.format(summary.followUps)}</dd></div>
            <div><dt>{newSeries.label}</dt><dd>{number.format(summary.newCount)}</dd></div>
          </dl>
          {hasData ? (
            <ul className="cm-monthly-legend" aria-label="คำอธิบายสีของกราฟ">
              {legend.map(({ status, color, label }) => (
                <li key={status}><i aria-hidden="true" style={{ backgroundColor: color }} />{label}</li>
              ))}
              <li><i aria-hidden="true" className="cm-monthly-line-key" />{newSeries.label}</li>
            </ul>
          ) : null}
        </div>
      ) : null}

      {hasData ? (
        <div className="cm-monthly-chart">
          <div className="cm-monthly-axis" aria-hidden="true">
            {ticks.map((tick) => <span key={tick}>{number.format(tick)}</span>)}
          </div>
          <div className="cm-monthly-plot" onPointerLeave={() => setHoveredKey(undefined)}>
            <svg aria-hidden="true" className="cm-monthly-svg" preserveAspectRatio="none" viewBox={`0 0 ${plotWidth} ${baseline}`}>
              {activeMonth ? <rect className="cm-monthly-band" x={activeIndex * slot} y="0" width={slot} height={baseline} /> : null}
              {ticks.map((tick) => (
                <line className="cm-monthly-gridline" key={tick} x1="0" x2={plotWidth} y1={y(tick)} y2={y(tick)} />
              ))}
              {months.map((month, index) => {
                const left = x(index) - barWidth / 2;
                const top = y(month.followUps);
                const clipId = `${id}-stack-${index}`;
                let consumed = 0;
                return (
                  <g key={month.key} data-month-stack={month.key}>
                    <clipPath id={clipId}><rect x={left} y={top} width={barWidth} height={baseline - top + 5} rx="5" /></clipPath>
                    <g clipPath={`url(#${clipId})`}>
                      {month.segments.map(({ status, count, color }) => {
                        const bottom = y(consumed);
                        consumed += count;
                        const top = y(consumed);
                        return <rect key={status} data-status={status} x={left} y={top} width={barWidth} height={bottom - top} fill={color} />;
                      })}
                    </g>
                  </g>
                );
              })}
              <polyline className="cm-monthly-line" points={months.map(({ newCount }, index) => `${x(index)},${y(newCount)}`).join(" ")} />
              {months.map(({ key, newCount }, index) => <circle className="cm-monthly-dot" key={key} cx={x(index)} cy={y(newCount)} r="4" />)}
            </svg>

            <div className="cm-monthly-months" role="group" aria-label="เลือกเดือนเพื่อดูรายละเอียด" style={{ "--cm-month-count": months.length } as CSSProperties}>
              {months.map((month) => (
                <button
                  aria-controls={activeMonth?.key === month.key ? `${id}-details` : undefined}
                  aria-label={`${month.title} รวม ${number.format(month.total)} งาน`}
                  aria-pressed={selectedKey === month.key}
                  data-highlighted={activeMonth?.key === month.key || undefined}
                  key={month.key}
                  onClick={() => {
                    setHoveredKey(undefined);
                    setSelectedKey(selectedKey === month.key ? undefined : month.key);
                  }}
                  onKeyDown={(event) => {
                    if (event.key === "Escape") {
                      setSelectedKey(undefined);
                      setHoveredKey(undefined);
                    }
                  }}
                  onPointerEnter={(event) => {
                    if (event.pointerType === "mouse") setHoveredKey(month.key);
                  }}
                  type="button"
                >{month.month}</button>
              ))}
            </div>

            {activeMonth ? (
              <div
                className="cm-monthly-details"
                id={`${id}-details`}
                role="status"
                style={{ left: `clamp(0px, calc(${tooltipAnchor}% ${tooltipOffset}), calc(100% - var(--cm-monthly-tooltip-width)))` }}
              >
                <strong>{activeMonth.title}</strong>
                <dl>
                  <div><dt>รวม</dt><dd>{number.format(activeMonth.total)}</dd></div>
                  {activeMonth.details.map(({ status, color, label, count }) => (
                    <div key={status}><dt><i aria-hidden="true" style={{ backgroundColor: color }} />{label}</dt><dd>{number.format(count)}</dd></div>
                  ))}
                </dl>
              </div>
            ) : null}
          </div>
        </div>
      ) : <p className="dashboard-workspace-empty">ยังไม่มีงานซ่อมในช่วงที่เลือก</p>}
    </section>
  );
}
