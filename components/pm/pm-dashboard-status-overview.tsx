import { DashboardWorkspacePanel } from "../dashboard-workspace";
import type { PmDashboardSummary } from "../../modules/pm/pm-dashboard-query";

export function PmDashboardStatusOverview({ overview }: { overview: PmDashboardSummary["statusOverview"] }) {
  const nonzero = overview.rows.filter((row) => row.value > 0);
  return (
    <DashboardWorkspacePanel title="สถานะงาน PM" icon="checklist" aside={overview.total + " งานในปีนี้"}>
      <div className="dashboard-workspace-bars">
        {(nonzero.length ? nonzero : overview.rows).map((row) => {
          const percent = overview.total ? (row.value / overview.total) * 100 : 0;
          return (
            <div className="dashboard-workspace-bar" key={row.status} title={Math.round(percent) + "%"}>
              <span>{row.label}</span>
              <span aria-hidden="true" className="dashboard-workspace-bar-track">
                <span style={{ width: percent + "%", backgroundColor: row.color }} />
              </span>
              <strong>{row.value}</strong>
            </div>
          );
        })}
      </div>
    </DashboardWorkspacePanel>
  );
}
