import { ChevronDown, Search, SlidersHorizontal } from "lucide-react";
import Link from "next/link";
import { AdminScopeHiddenFields } from "../../../components/admin-site-scope-selector";
import { PreserveListPositionForm } from "../../../components/preserve-list-position";
import type { AdminSiteScope } from "../../../modules/admin/admin-site-scope";
import type { IssueTrackingQuery } from "../../../modules/store/issue-tracking-query";

export function IssueTrackingFilterPanel({
  activeFilterCount,
  query,
  scope,
  storageKey,
}: {
  activeFilterCount: number;
  query: IssueTrackingQuery;
  scope: AdminSiteScope;
  storageKey: string;
}) {
  return (
    <section aria-label="ตัวกรอง Stock Issue" className="dashboard-workspace-panel">
      <PreserveListPositionForm
        action="/dashboardstore/issue"
        className="inventory-toolbar"
        method="get"
        storageKey={storageKey}
        targetId="issue-tracking-scroll-position"
      >
        <AdminScopeHiddenFields scope={scope} />
        <input name="view" type="hidden" value="tracking" />
        <div className="inventory-toolbar-row">
          <label className="module-search" data-form-field><span data-field-caption aria-hidden="true">ค้นหาใบเบิก</span>
            <Search aria-hidden="true" size={17} />
            <input aria-label="ค้นหาใบเบิก" defaultValue={query.search} name="q" placeholder="เลขใบเบิก, CM, ผู้ขอ หรือรายการ" data-form-control />
          </label>
          <button className="dashboard-workspace-control dashboard-workspace-control-primary" type="submit">ค้นหา</button>
          <Link className="dashboard-workspace-control" href={`/dashboardstore/issue?organizationId=${scope.organization.id}&plantId=${scope.plant.id}&view=tracking`} scroll={false}>ล้างตัวกรอง</Link>
        </div>
        <details className="group" data-testid="issue-filter-bar">
          <summary className="dashboard-workspace-control cursor-pointer list-none">
            <SlidersHorizontal aria-hidden="true" size={16} /> ตัวกรอง · {issueKindLabel(query.itemKind)}
            {activeFilterCount ? <span className="text-[var(--primary)]">{activeFilterCount}</span> : null}
            <ChevronDown aria-hidden="true" className="transition-transform group-open:rotate-180" size={15} />
          </summary>
          <div className="inventory-advanced">
            <label className="inventory-field" data-form-field>
              <span data-field-caption>ชนิดรายการ</span>
              <select className="inventory-input" defaultValue={query.itemKind} name="itemKind" data-form-control>
                <option value="SPARE_PART">อะไหล่</option>
                <option value="CHEMICAL">สารเคมี</option>
                <option value="OIL">น้ำมัน</option>
              </select>
            </label>
            <label className="inventory-field" data-form-field>
              <span data-field-caption>สถานะ</span>
              <select className="inventory-input" defaultValue={query.status} name="status" data-form-control>
                <option value="ALL">สถานะทั้งหมด</option>
                <option value="WAITING">รออนุมัติ</option>
                <option value="IN_PROGRESS">กำลังดำเนินการ</option>
                <option value="COMPLETED">เสร็จสิ้น</option>
                <option value="CANCELED">ยกเลิก / ปฏิเสธ</option>
              </select>
            </label>
            <button className="dashboard-workspace-control dashboard-workspace-control-primary self-end justify-self-start" type="submit">ใช้ตัวกรอง</button>
          </div>
        </details>
      </PreserveListPositionForm>
    </section>
  );
}

function issueKindLabel(value: string) {
  if (value === "CHEMICAL") return "สารเคมี";
  if (value === "OIL") return "น้ำมัน";
  return "อะไหล่";
}
