"use client";

import Link from "next/link";
import { ChevronDown, Search } from "lucide-react";
import { useRouter } from "next/navigation";
import type { FormEvent } from "react";
import { statusLabels, urgencyLabels, Urgency, WorkStatus } from "../modules/cm-work/cm-work-types";
import { AutoSubmitSelect } from "./auto-submit-select";
import { CmDateFilterBar } from "./cm-date-filter-bar";
import { WorkspaceArtwork } from "./workspace-artwork";

type Option = {
  id: string;
  name: string;
};

type FilterValues = {
  search?: string;
  status?: string;
  statusGroup?: string;
  categoryId?: string;
  zoneId?: string;
  urgency?: string;
  claimantId?: string;
  mode?: "day" | "range" | "month" | "year" | "all";
  date?: string;
  startDate?: string;
  endDate?: string;
  month?: string;
  year?: string;
};

export function FilterBar({
  values,
  categories,
  zones,
  claimants,
  initiallyUnset = false,
}: {
  values: FilterValues;
  categories: Option[];
  zones: Option[];
  claimants: Option[];
  initiallyUnset?: boolean;
}) {
  const router = useRouter();
  const activeFilterCount =
    [values.status, values.categoryId, values.zoneId, values.urgency, values.claimantId].filter(Boolean).length +
    Number(!initiallyUnset);

  function applyFilters(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const params = new URLSearchParams();
    for (const [name, value] of new FormData(event.currentTarget)) {
      if (typeof value === "string" && value.trim()) params.set(name, value.trim());
    }
    if (params.has("status")) params.delete("statusGroup");
    router.push(params.size ? `/work?${params}` : "/work", { scroll: false });
  }

  return (
    <form className="work-list-filter-bar" action="/work" method="get" onSubmit={applyFilters}>
      {values.statusGroup ? <input type="hidden" name="statusGroup" value={values.statusGroup} /> : null}
      <label className="module-search min-w-[min(100%,15rem)] flex-1" data-form-field><span data-field-caption aria-hidden="true">ค้นหางาน CM</span>
        <Search aria-hidden="true" size={17} />
        <input aria-label="ค้นหางาน CM" defaultValue={values.search ?? ""} name="search" placeholder="ค้นหาเลขงาน เครื่องจักร หรือผู้แจ้ง" data-form-control />
      </label>
      <button className="dashboard-workspace-control dashboard-workspace-control-primary" type="submit">ค้นหา</button>
      <details className="dashboard-workspace-filter group" data-testid="work-filter-bar">
        <summary className="dashboard-workspace-control cursor-pointer list-none">
          <WorkspaceArtwork name="settings" placement="icon" /> ตัวกรอง
          {activeFilterCount ? <span className="text-[var(--primary)]">{activeFilterCount}</span> : null}
          <ChevronDown aria-hidden="true" className="transition-transform group-open:rotate-180" size={15} />
        </summary>
        <div className="dashboard-workspace-filter-data grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <SelectFilter label="สถานะ" name="status" value={values.status} options={Object.values(WorkStatus).map((status) => ({ id: status, name: statusLabels[status] }))} />
          <SelectFilter label="หมวดงาน" name="categoryId" value={values.categoryId} options={categories} />
          <SelectFilter label="พื้นที่" name="zoneId" value={values.zoneId} options={zones} />
          <SelectFilter label="ความเร่งด่วน" name="urgency" value={values.urgency} options={Object.values(Urgency).map((urgency) => ({ id: urgency, name: urgencyLabels[urgency] }))} />
          <SelectFilter label="ผู้รับงาน" name="claimantId" value={values.claimantId} options={claimants} />
          <CmDateFilterBar
            defaultDate={values.date}
            defaultEndDate={values.endDate}
            defaultMode={values.mode}
            defaultMonth={values.month}
            defaultStartDate={values.startDate}
            defaultYear={values.year}
            initiallyUnset={initiallyUnset}
          />
          <button className="dashboard-workspace-control dashboard-workspace-control-primary self-end justify-self-start" type="submit">
            ใช้ตัวกรอง
          </button>
        </div>
      </details>
      <Link className="dashboard-workspace-control work-list-clear" href="/work" scroll={false}>ล้างตัวกรอง</Link>
    </form>
  );
}

function SelectFilter({ label, name, value, options }: { label: string; name: string; value?: string; options: Option[] }) {
  return (
    <label className="grid gap-1 text-sm" data-form-field>
      <span className="text-[var(--muted)]" data-field-caption>{label}</span>
      <AutoSubmitSelect
        className="rounded-2xl border border-[var(--line)] bg-[var(--soft)] px-3 py-3 outline-none"
        defaultValue={value ?? ""}
        name={name} data-form-control
      >
        <option value="">ทั้งหมด</option>
        {options.map((option) => (
          <option key={option.id} value={option.id}>
            {option.name}
          </option>
        ))}
      </AutoSubmitSelect>
    </label>
  );
}
