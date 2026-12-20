"use client";

import Form from "next/form";
import Link from "next/link";
import { ChevronDown, SlidersHorizontal } from "lucide-react";
import { useState } from "react";
import type { PmWorkFilter } from "../../modules/pm/pm-filter";

type Option = { id: string; label: string };
export function PmFilterBar({ filter, scope, groups, assets, assignees }: { filter: PmWorkFilter; scope: { organizationId: string; plantId: string }; groups: Option[]; assets: Option[]; assignees: Option[] }) {
  const [resetCount, setResetCount] = useState(0);
  const clear = `/dashboardpm/work?${new URLSearchParams(scope)}`;
  const active = [filter.groupId, filter.assetId, filter.assigneeId, filter.result, filter.overdue].filter(Boolean).length;
  return <Form action="/dashboardpm/work" className="dashboard-workspace-panel pm-work-filters" key={resetCount} scroll={false}>
    <input name="organizationId" type="hidden" value={scope.organizationId} /><input name="plantId" type="hidden" value={scope.plantId} />
    <div className="pm-work-dates">
      <Field label="ตั้งแต่"><input className={control} defaultValue={filter.startDate} name="startDate" type="date" data-form-control /></Field>
      <Field label="ถึง"><input className={control} defaultValue={filter.endDate} name="endDate" type="date" data-form-control /></Field>
    </div>
    <Select label="สถานะ" name="lifecycle" value={filter.lifecycle} options={[{ id: "PLANNED", label: "ตามแผน" }, { id: "IN_PROGRESS", label: "กำลังดำเนินการ" }, { id: "COMPLETED", label: "เสร็จสิ้น" }, { id: "CANCELED", label: "ยกเลิก" }]} />
    <div className="pm-work-filter-actions">
      <details className="group">
        <summary className="dashboard-workspace-control cursor-pointer list-none"><SlidersHorizontal aria-hidden="true" size={17} /> ตัวกรองเพิ่มเติม{active ? ` (${active})` : ""}<ChevronDown aria-hidden="true" className="group-open:rotate-180" size={15} /></summary>
        <div className="dashboard-workspace-filter-data pm-work-advanced">
          <Select label="PM Group" name="groupId" value={filter.groupId} options={groups} />
          <Select label="Asset" name="assetId" value={filter.assetId} options={assets} />
          <Select label="ผู้รับผิดชอบ" name="assigneeId" value={filter.assigneeId} options={assignees} />
          <Select label="ผล PM" name="result" value={filter.result} options={[{ id: "NORMAL", label: "ปกติ" }, { id: "ABNORMAL", label: "ผิดปกติ" }]} />
          <label className="flex min-h-11 items-center gap-2 self-end text-sm font-semibold"><input defaultChecked={filter.overdue} name="overdue" type="checkbox" value="1" /> เกินกำหนดเท่านั้น</label>
        </div>
      </details>
      <button className="dashboard-workspace-control dashboard-workspace-control-primary" type="submit">แสดงผล</button>
      <Link className="dashboard-workspace-text-link" href={clear} onNavigate={() => setResetCount((count) => count + 1)} scroll={false}>ล้างตัวกรอง</Link>
    </div>
  </Form>;
}
const control = "min-h-11 min-w-0 w-full rounded-xl border border-[var(--line)] bg-[var(--soft)] px-3";
function Field({ label, children }: { label: string; children: React.ReactNode }) { return <label className="grid min-w-0 gap-1 text-sm font-bold" data-form-field><span className="text-[var(--muted)]" data-field-caption>{label}</span>{children}</label>; }
function Select({ label, name, value, options }: { label: string; name: string; value?: string; options: Option[] }) { return <Field label={label}><select className={control} defaultValue={value ?? ""} name={name} data-form-control><option value="">ทั้งหมด</option>{options.map(option => <option key={option.id} value={option.id}>{option.label}</option>)}</select></Field>; }
