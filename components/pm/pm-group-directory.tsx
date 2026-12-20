"use client";

import { Search } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { WorkspaceArtwork } from "../workspace-artwork";

type GroupEntry = { id: string; href: string; code: string; name: string; count: number; active: boolean };

export function PmGroupDirectory({ entries, selectedId }: { entries: GroupEntry[]; selectedId?: string }) {
  const [search, setSearch] = useState("");
  const query = search.trim().toLocaleLowerCase();
  const visible = entries.filter((group) => `${group.code} ${group.name}`.toLocaleLowerCase().includes(query));

  return (
    <section className="dashboard-workspace-panel grid gap-3">
      <h2 className="pm-ui-title"><WorkspaceArtwork name="checklist" placement="icon" />รายการกลุ่ม</h2>
      <label className="pm-ui-search" data-form-field><span data-field-caption aria-hidden="true">ค้นหารหัสหรือชื่อกลุ่ม</span>
        <Search aria-hidden="true" size={17} />
        <input aria-label="ค้นหารหัสหรือชื่อกลุ่ม" placeholder="ค้นหารหัสหรือชื่อกลุ่ม" type="search" value={search} onChange={(event) => setSearch(event.target.value)} data-form-control />
      </label>
      <ul className="pm-group-directory">
        {visible.map((group) => (
          <li key={group.id}>
            <Link aria-current={group.id === selectedId ? "page" : undefined} href={group.href} prefetch={false} scroll={false}>
              <span><strong>{group.code}</strong><span className="pm-work-secondary">{group.name}</span></span>
              <span className="pm-work-secondary">{group.count} Assets</span>
              <span className="pm-ui-badge" data-tone={group.active ? "green" : "amber"}>{group.active ? "Active" : "Inactive"}</span>
            </Link>
          </li>
        ))}
      </ul>
      {!visible.length ? <p className="dashboard-workspace-empty">{entries.length ? "ไม่พบกลุ่มที่ตรงกับคำค้น" : "ยังไม่มีกลุ่ม PM ในไซต์นี้"}</p> : null}
    </section>
  );
}
