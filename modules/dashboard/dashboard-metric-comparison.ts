import { bangkokDayWindow, getBangkokDateString } from "../../lib/date-time/bangkok-time";
import { formatCompactBaht } from "../../lib/compact-baht";
import type { ParsedCmDateFilter } from "../filters/cm-date-filter";

type DateWindow = { start: Date; endExclusive: Date };

export type DashboardMetricComparison = {
  current: number;
  previous: number;
  label: string;
  currency?: "THB";
  display?: "amount";
};

const percentFormat = new Intl.NumberFormat("th-TH", {
  style: "percent", signDisplay: "exceptZero", maximumFractionDigits: 1,
});
const smallPercentFormat = new Intl.NumberFormat("th-TH", {
  style: "percent", signDisplay: "exceptZero", maximumSignificantDigits: 1,
});
const countFormat = new Intl.NumberFormat("th-TH", { signDisplay: "exceptZero" });
const moneyFormat = new Intl.NumberFormat("th-TH", {
  style: "currency", currency: "THB", currencyDisplay: "narrowSymbol", signDisplay: "exceptZero",
});

export function formatDashboardMetricComparison({ current, previous, label, currency, display }: DashboardMetricComparison) {
  if (currency) {
    current = Math.round(current * 100) / 100;
    previous = Math.round(previous * 100) / 100;
  }
  const difference = current - previous;
  const direction = difference > 0 ? "up" : difference < 0 ? "down" : "flat";
  if (display === "amount" && currency) {
    return {
      direction,
      value: (difference > 0 ? "+" : "") + formatCompactBaht(difference),
      exactValue: moneyFormat.format(difference),
      label,
    } as const;
  }
  if (display === "amount") return { direction, value: countFormat.format(difference), label } as const;
  if (previous === 0 && difference !== 0) {
    return {
      direction,
      value: (currency ? moneyFormat : countFormat).format(difference),
      label: `${label} (จาก 0)`,
    } as const;
  }

  const ratio = previous === 0 ? 0 : difference / Math.abs(previous);
  const formatter = ratio !== 0 && Math.abs(ratio) < 0.001 ? smallPercentFormat : percentFormat;
  return { direction, value: formatter.format(ratio), label } as const;
}

export function describeDashboardMetricComparison(comparison?: DashboardMetricComparison) {
  if (!comparison) return;
  const { value, exactValue, label } = formatDashboardMetricComparison(comparison);
  return `${exactValue ?? value} ${label}`;
}

export function previousDashboardWindow(
  { start, endExclusive }: DateWindow,
  mode: ParsedCmDateFilter["mode"] | "year-to-date",
): (DateWindow & { label: string }) | null {
  if (mode === "all") return null;

  const [year, month] = getBangkokDateString(start).split("-").map(Number);
  if (mode === "year-to-date") {
    const endDate = getBangkokDateString(endExclusive);
    const [endYear, endMonth, endDay] = endDate.split("-").map(Number);
    const priorMonthLastDay = new Date(Date.UTC(endYear - 1, endMonth, 0)).getUTCDate();
    const previousEndDate = new Date(Date.UTC(endYear - 1, endMonth - 1, Math.min(endDay, priorMonthLastDay)));
    const timeOfDay = endExclusive.getTime() - bangkokDayWindow(endDate).start.getTime();
    return {
      start: bangkokDayWindow(`${year - 1}-01-01`).start,
      endExclusive: new Date(bangkokDayWindow(previousEndDate.toISOString().slice(0, 10)).start.getTime() + timeOfDay),
      label: "เทียบช่วงเดียวกันปีก่อน",
    };
  }
  if (mode === "year" || mode === "month") {
    const previousStartDate = mode === "year" ? new Date(Date.UTC(year - 1, 0, 1)) : new Date(Date.UTC(year, month - 2, 1));
    return {
      start: bangkokDayWindow(previousStartDate.toISOString().slice(0, 10)).start,
      endExclusive: start,
      label: mode === "year" ? "เทียบปีก่อน" : "เทียบเดือนก่อน",
    };
  }
  return {
    start: new Date(start.getTime() - (endExclusive.getTime() - start.getTime())),
    endExclusive: start,
    label: mode === "day" ? "เทียบวันก่อน" : "เทียบช่วงก่อนหน้า",
  };
}
