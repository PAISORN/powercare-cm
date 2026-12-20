"use client";

import { ChevronDown, ChevronRight, CircleDot, Globe2, PanelLeftClose, PanelLeftOpen, Search } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { WorkspaceArtwork } from "../workspace-artwork";

export type PmCheckSheetTreeItem = {
  id: string;
  code: string;
  name: string;
  level: string;
  assetType: string;
  href: string;
  children: PmCheckSheetTreeItem[];
};

export type PmCheckSheetTreeSystem = {
  id: string;
  code: string;
  name: string;
  branches: PmCheckSheetTreeItem[];
};

function filterBranches(items: PmCheckSheetTreeItem[], query: string): PmCheckSheetTreeItem[] {
  return items.flatMap((item) => {
    if (`${item.code} ${item.name} ${item.assetType}`.toLocaleLowerCase().includes(query)) return [item];
    const children = filterBranches(item.children, query);
    return children.length ? [{ ...item, children }] : [];
  });
}

export function PmCheckSheetTree({
  systems,
  review,
  selectedAssetId,
}: {
  systems: PmCheckSheetTreeSystem[];
  review: PmCheckSheetTreeItem[];
  selectedAssetId?: string;
}) {
  const expandable = useMemo(() => {
    const keys: string[] = systems.map((system) => `system:${system.id}`);
    const visit = (item: PmCheckSheetTreeItem) => {
      if (item.children.length) keys.push(`asset:${item.id}`);
      item.children.forEach(visit);
    };
    systems.forEach((system) => system.branches.forEach(visit));
    review.forEach(visit);
    return keys;
  }, [review, systems]);
  const selectedPath = useMemo(() => {
    const keys = new Set<string>();
    if (!selectedAssetId) return keys;
    const visit = (item: PmCheckSheetTreeItem): boolean => {
      const selected = item.id === selectedAssetId || item.children.some(visit);
      if (selected && item.children.length) keys.add(`asset:${item.id}`);
      return selected;
    };
    for (const system of systems) {
      if (system.branches.some(visit)) keys.add(`system:${system.id}`);
    }
    review.some(visit);
    return keys;
  }, [review, selectedAssetId, systems]);
  const [expanded, setExpanded] = useState<Set<string>>(() => selectedPath);
  const [search, setSearch] = useState("");
  const query = search.trim().toLocaleLowerCase();
  const visibleSystems = query ? systems.flatMap((system) => {
    if (`${system.code} ${system.name}`.toLocaleLowerCase().includes(query)) return [system];
    const branches = filterBranches(system.branches, query);
    return branches.length ? [{ ...system, branches }] : [];
  }) : systems;
  const visibleReview = query ? filterBranches(review, query) : review;
  const openBranches = query ? new Set(expandable) : expanded;
  useEffect(() => {
    if (!selectedPath.size) return;
    setExpanded((current) => new Set([...current, ...selectedPath]));
  }, [selectedPath]);
  const toggle = (key: string) =>
    setExpanded((current) => {
      const next = new Set(current);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });

  return (
    <section className="dashboard-workspace-panel grid gap-3" aria-label="Assets Tree สำหรับ PM Check Sheet">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="pm-ui-title"><WorkspaceArtwork name="assets" placement="icon" />Assets Tree</h2>
        <div className="flex gap-2">
          <button className={treeButton} disabled={Boolean(query)} onClick={() => setExpanded(new Set(expandable))} type="button"><PanelLeftOpen aria-hidden="true" size={15}/>ขยาย</button>
          <button className={treeButton} disabled={Boolean(query)} onClick={() => setExpanded(new Set())} type="button"><PanelLeftClose aria-hidden="true" size={15}/>ย่อ</button>
        </div>
      </div>
      <label className="pm-ui-search" data-form-field><span data-field-caption aria-hidden="true">ค้นหา Asset</span><Search aria-hidden="true" size={17} /><input aria-label="ค้นหา Asset" placeholder="ค้นหา Asset" type="search" value={search} onChange={(event) => setSearch(event.target.value)} data-form-control /></label>
      <div className="pm-check-tree" role="tree">
        {visibleSystems.map((system) => {
          const key = `system:${system.id}`;
          const open = openBranches.has(key);
          return <div className="mb-1" key={system.id}>
            <button aria-expanded={open} disabled={Boolean(query)} className="flex min-h-11 w-full items-center gap-2 rounded-xl px-2 text-left text-sm font-bold text-[var(--ink)] hover:bg-[var(--soft)]" onClick={() => toggle(key)} type="button">
              {open ? <ChevronDown size={15}/> : <ChevronRight size={15}/>}<Globe2 className="text-[var(--primary)]" size={16}/><span className="wrap-anywhere">{system.code} · {system.name}</span>
            </button>
            {open ? <TreeItems items={system.branches} expanded={openBranches} onToggle={query ? undefined : toggle} selectedAssetId={selectedAssetId} depth={1}/> : null}
          </div>;
        })}
        {visibleReview.length ? <div className="mt-2 border-t border-amber-200 pt-2"><p className="px-3 py-2 text-xs font-black text-amber-700">รอตรวจสอบโครงสร้าง</p><TreeItems items={visibleReview} expanded={openBranches} onToggle={query ? undefined : toggle} selectedAssetId={selectedAssetId} depth={0}/></div> : null}
        {!visibleSystems.length && !visibleReview.length ? <p className="dashboard-workspace-empty">ยังไม่พบ Asset</p> : null}
      </div>
    </section>
  );
}

function TreeItems({ items, expanded, onToggle, selectedAssetId, depth }: { items: PmCheckSheetTreeItem[]; expanded: Set<string>; onToggle?: (key: string) => void; selectedAssetId?: string; depth: number }) {
  return <>{items.map((item) => {
    const key = `asset:${item.id}`;
    const open = expanded.has(key);
    const selected = selectedAssetId === item.id;
    return <div key={item.id} role="treeitem" aria-selected={selected}>
      <div className="pm-check-tree-item" data-selected={selected || undefined} style={{ paddingInlineStart: `${Math.min(depth, 6) * 14 + 4}px` }}>
        {item.children.length ? <button aria-label={`${open ? "ย่อ" : "ขยาย"} ${item.code}`} className="grid size-7 shrink-0 place-items-center rounded-lg text-slate-500 hover:bg-white" disabled={!onToggle} onClick={() => onToggle?.(key)} type="button">{open ? <ChevronDown size={14}/> : <ChevronRight size={14}/>}</button> : <span className="size-7 shrink-0"/>}
        <CircleDot className={selected ? "text-[var(--primary)]" : "text-slate-400"} size={15}/>
        <Link aria-current={selected ? "page" : undefined} className="ml-2 min-w-0 flex-1 py-2" href={item.href} prefetch={false} scroll={false}>
          <span className="block truncate text-sm font-bold text-slate-900">{item.code} · {item.name}</span>
          <span className="block truncate text-[11px] text-slate-500">{item.level}{item.assetType ? ` · ${item.assetType}` : ""}</span>
        </Link>
      </div>
      {item.children.length && open ? <TreeItems items={item.children} expanded={expanded} onToggle={onToggle} selectedAssetId={selectedAssetId} depth={depth + 1}/> : null}
    </div>;
  })}</>;
}

const treeButton = "inline-flex min-h-9 items-center gap-1 rounded-lg border border-slate-200 px-2.5 text-xs font-bold text-slate-600 hover:border-slate-400 hover:text-slate-900";
