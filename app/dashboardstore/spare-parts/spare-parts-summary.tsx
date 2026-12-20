import type { WorkspaceArtworkName } from "../../../components/workspace-artwork";
import { DashboardMetricBody } from "../../../components/dashboard-workspace";

export function SparePartsSummary({
  activePartCount,
  canViewStockValue,
  categoryCount,
  lowStockPartCount,
  partCount,
  totalPartValue,
}: {
  activePartCount: number;
  canViewStockValue: boolean;
  categoryCount: number;
  lowStockPartCount: number;
  partCount: number;
  totalPartValue: number;
}) {
  return (
    <section aria-label="สรุปอะไหล่" className="dashboard-workspace-metrics">
      <SummaryCard
        artwork="inventory"
        label="มูลค่าอะไหล่รวม"
        sublabel={canViewStockValue ? "บาท" : "ไม่มีสิทธิ์ดูมูลค่า"}
        value={canViewStockValue ? formatCompactMoney(totalPartValue) : "-"}
      />
      <SummaryCard
        artwork="work-order"
        label="รายการอะไหล่ทั้งหมด"
        sublabel="รายการ"
        value={formatQuantity(partCount)}
      />
      <SummaryCard
        artwork="complete"
        label="รายการที่เปิดใช้งาน"
        sublabel="รายการ"
        value={formatQuantity(activePartCount)}
      />
      <SummaryCard
        artwork="warning"
        label="ถึงหรือต่ำกว่า Min"
        sublabel="รายการ"
        value={formatQuantity(lowStockPartCount)}
      />
      <SummaryCard
        artwork="checklist"
        label="หมวดหมู่อะไหล่"
        sublabel="หมวดหมู่"
        value={formatQuantity(categoryCount)}
      />
    </section>
  );
}

function SummaryCard({
  artwork,
  label,
  sublabel,
  value,
}: {
  artwork: WorkspaceArtworkName;
  label: string;
  sublabel: string;
  value: string;
}) {
  return (
    <article className="dashboard-workspace-metric">
      <DashboardMetricBody label={label} value={value} detail={sublabel} artwork={artwork} />
    </article>
  );
}

function formatCompactMoney(value: number) {
  return new Intl.NumberFormat("th-TH", {
    style: "currency",
    currency: "THB",
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(value);
}

function formatQuantity(value: number) {
  return new Intl.NumberFormat("th-TH", {
    maximumFractionDigits: 2,
  }).format(value);
}
