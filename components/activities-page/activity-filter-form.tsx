"use client";

import { ChevronDown, Search } from "lucide-react";
import { useRouter } from "next/navigation";
import type { FormEvent } from "react";
import type { ActivityBoardFilter, ActivityView } from "../../modules/activities/activity-types";

export function ActivityFilterForm({ filters, organizationId, plantId, statuses, view }: {
  filters: ActivityBoardFilter;
  organizationId: string;
  plantId: string;
  statuses: { status: string; label: string }[];
  view: ActivityView;
}) {
  const router = useRouter();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const query = new URLSearchParams();
    for (const [name, value] of new FormData(event.currentTarget)) {
      if (typeof value === "string" && value.trim()) query.set(name, value.trim());
    }
    router.push(`/activities?${query}`, { scroll: false });
  }

  return (
    <form action="/activities" className="my-activities-filters" onSubmit={submit} role="search">
      <input name="organizationId" type="hidden" value={organizationId} />
      <input name="plantId" type="hidden" value={plantId} />
      <input name="activityType" type="hidden" value={filters.type} />
      <input name="activityView" type="hidden" value={view} />
      <label className="my-activities-search" data-form-field>
        <span className="sr-only" data-field-caption>ค้นหาเลขงานหรือรายละเอียด</span>
        <Search aria-hidden="true" size={18} />
        <input defaultValue={filters.search} name="activitySearch" placeholder="ค้นหาเลขงานหรือรายละเอียด" type="search" data-form-control />
      </label>
      <label className="my-activities-select" data-form-field>
        <span className="sr-only" data-field-caption>กรองตามสถานะ</span>
        <select defaultValue={filters.status} name="activityStatus" data-form-control>
          <option value="all">สถานะทั้งหมด</option>
          {statuses.map(({ status, label }) => <option key={status} value={status}>{label}</option>)}
        </select>
        <ChevronDown aria-hidden="true" size={16} />
      </label>
      <label className="my-activities-select" data-form-field>
        <span className="sr-only" data-field-caption>เรียงกิจกรรมตามวันที่</span>
        <select defaultValue={filters.sort} name="activitySort" data-form-control>
          <option value="latest">ล่าสุด</option>
          <option value="oldest">เก่าสุด</option>
        </select>
        <ChevronDown aria-hidden="true" size={16} />
      </label>
      <button type="submit" className="dashboard-workspace-control dashboard-workspace-control-primary">ค้นหา</button>
    </form>
  );
}
