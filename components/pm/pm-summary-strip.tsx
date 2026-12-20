import type { WorkspaceArtworkName } from "../workspace-artwork";
import { DashboardMetricBody } from "../dashboard-workspace";

export type PmSummary = { today: number; planned: number; inProgress: number; overdue: number; completed: number; abnormal: number };

const metrics: { key: keyof PmSummary; label: string; artwork: WorkspaceArtworkName }[] = [
  { key: "today", label: "งานวันนี้", artwork: "pm" },
  { key: "planned", label: "ตามแผน", artwork: "checklist" },
  { key: "inProgress", label: "กำลังดำเนินการ", artwork: "cm" },
  { key: "overdue", label: "เกินกำหนด", artwork: "warning" },
  { key: "completed", label: "เสร็จสิ้น", artwork: "complete" },
  { key: "abnormal", label: "ผิดปกติ", artwork: "warning" },
];

export function PmSummaryStrip({ summary }: { summary: PmSummary }) {
  return (
    <section aria-label="PM summary" className="dashboard-workspace-metrics module-metrics-six">
      {metrics.map(({ key, label, artwork }) => (
        <article className="dashboard-workspace-metric" key={key}>
          <DashboardMetricBody label={label} value={summary[key]} artwork={artwork} />
        </article>
      ))}
    </section>
  );
}
