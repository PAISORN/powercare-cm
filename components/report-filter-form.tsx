"use client";

import { ChevronDown, Search, SlidersHorizontal } from "lucide-react";
import Form from "next/form";
import Link from "next/link";
import { useState } from "react";
import { Urgency, WorkStatus, statusLabels, urgencyLabels } from "../modules/cm-work/cm-work-types";
import type { ReportFilter } from "../modules/reports/report-filter";
import { CmDateFilterBar } from "./cm-date-filter-bar";

type Option = { id: string; name: string };

export function ReportFilterForm({
  action = "/reports",
  clearHref = "/reports",
  filter,
  categories,
  zones,
  claimants,
}: {
  action?: string;
  clearHref?: string;
  filter: ReportFilter;
  categories: Option[];
  zones: Option[];
  claimants: Option[];
}) {
  const [resetCount, setResetCount] = useState(0);
  const activeAdvancedFilters = [
    filter.requester, filter.department, filter.status, filter.categoryId,
    filter.zoneId, filter.urgency, filter.claimantId,
  ].filter(Boolean).length;

  return (
    <Form action={action} className="dashboard-workspace-panel cm-report-filter" key={resetCount} scroll={false}>
      <div className="cm-report-date">
        <CmDateFilterBar
          defaultDate={filter.dateInput.date}
          defaultEndDate={filter.dateInput.endDate}
          defaultMode={filter.dateInput.mode}
          defaultMonth={filter.dateInput.month}
          defaultStartDate={filter.dateInput.startDate}
          defaultYear={filter.dateInput.year}
          label="ช่วงวันที่"
        />
      </div>
      <TextFilter searchable label="CM Number" name="number" placeholder="CM-RTB-2026-06-0001" value={filter.number} />
      <TextFilter searchable label="Machine Name" name="machineName" placeholder="ค้นหาชื่อเครื่องจักร" value={filter.machineName} />

      <div className="cm-report-filter-actions">
        <details className="cm-report-advanced group">
          <summary className="dashboard-workspace-control">
            <SlidersHorizontal aria-hidden="true" size={17} />
            ตัวกรองเพิ่มเติม{activeAdvancedFilters ? ` (${activeAdvancedFilters})` : ""}
            <ChevronDown aria-hidden="true" className="transition-transform group-open:rotate-180" size={15} />
          </summary>
          <div className="cm-report-advanced-fields">
            <TextFilter label="Requester" name="requester" placeholder="Requester name" value={filter.requester} />
            <TextFilter label="Department" name="department" placeholder="Operations" value={filter.department} />
            <SelectFilter
              label="Status"
              name="status"
              options={Object.values(WorkStatus).map((status) => ({ id: status, name: statusLabels[status] }))}
              value={filter.status}
            />
            <SelectFilter label="Category" name="categoryId" options={categories} value={filter.categoryId} />
            <SelectFilter label="Zone" name="zoneId" options={zones} value={filter.zoneId} />
            <SelectFilter
              label="Urgency"
              name="urgency"
              options={Object.values(Urgency).map((urgency) => ({ id: urgency, name: urgencyLabels[urgency] }))}
              value={filter.urgency}
            />
            <SelectFilter label="Claimant" name="claimantId" options={claimants} value={filter.claimantId} />
          </div>
        </details>
        <button className="dashboard-workspace-control dashboard-workspace-control-primary cm-report-filter-submit" type="submit">
          ดูรายงาน
        </button>
        <Link className="cm-report-filter-clear" href={clearHref} onNavigate={() => setResetCount((count) => count + 1)} scroll={false}>
          ล้างตัวกรอง
        </Link>
      </div>
    </Form>
  );
}

function TextFilter({
  searchable = false,
  label,
  name,
  placeholder,
  value,
}: {
  searchable?: boolean;
  label: string;
  name: string;
  placeholder: string;
  value?: string;
}) {
  return (
    <label className="cm-report-filter-field" data-form-field>
      <span data-field-caption>{label}</span>
      <span className="cm-report-filter-input">
        {searchable ? <Search aria-hidden="true" className="shrink-0 text-[var(--muted)]" size={17} /> : null}
        <input defaultValue={value ?? ""} name={name} placeholder={placeholder} data-form-control />
      </span>
    </label>
  );
}

function SelectFilter({ label, name, options, value }: { label: string; name: string; options: Option[]; value?: string }) {
  return (
    <label className="cm-report-filter-field" data-form-field>
      <span data-field-caption>{label}</span>
      <select className="cm-report-filter-select" defaultValue={value ?? ""} name={name} data-form-control>
        <option value="">All</option>
        {options.map((option) => (
          <option key={option.id} value={option.id}>
            {option.name}
          </option>
        ))}
      </select>
    </label>
  );
}
