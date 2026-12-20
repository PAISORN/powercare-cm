"use client";

import { AlertTriangle, Search, X } from "lucide-react";
import { useId, useMemo, useState } from "react";
import { WorkspaceArtwork } from "../workspace-artwork";

export type PmGroupAssetOption = {
  id: string;
  code: string | null;
  nameTh: string;
  nameEn?: string | null;
  typeName?: string | null;
  zoneName?: string | null;
  operatingStatus: string;
};

export function PmGroupAssetPicker({
  assets,
  defaultSelectedIds = [],
  staleAssets = [],
  name = "assetIds",
}: {
  assets: PmGroupAssetOption[];
  defaultSelectedIds?: string[];
  staleAssets?: PmGroupAssetOption[];
  name?: string;
}) {
  const searchId = useId();
  const [query, setQuery] = useState("");
  const [selectedIds, setSelectedIds] = useState(() => new Set(defaultSelectedIds));
  const normalizedQuery = query.trim().toLocaleLowerCase();
  const visibleAssets = useMemo(() => assets.filter((asset) => {
    if (!normalizedQuery) return true;
    return [asset.code, asset.nameTh, asset.nameEn, asset.typeName, asset.zoneName, asset.operatingStatus]
      .some((value) => value?.toLocaleLowerCase().includes(normalizedQuery));
  }), [assets, normalizedQuery]);

  function toggle(id: string) {
    setSelectedIds((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  return <fieldset className="grid gap-3">
    <legend className="pm-ui-title"><WorkspaceArtwork name="assets" placement="icon" />เครื่องจักรในกลุ่ม</legend>
    <p className="text-xs text-[var(--muted)]">Select registered Assets individually. Parent and Child Assets are not selected automatically.</p>
    {[...selectedIds].map((id) => <input key={id} name={name} type="hidden" value={id} />)}
    <label className="sr-only" htmlFor={searchId}>Search Assets</label>
    <div className="relative" data-form-field>
      <span data-field-caption aria-hidden="true">Search Assets</span>
      <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted)]" size={18} />
      <input
        className="min-h-12 w-full rounded-2xl border border-[var(--line)] bg-[var(--soft)] py-3 pl-10 pr-3 text-[var(--ink)] outline-none focus:border-[var(--primary)] focus:ring-2 focus:ring-[var(--primary)]/20"
        id={searchId}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Search by code, name, type, Zone, or status"
        type="search"
        value={query} data-form-control
      />
    </div>
    <p aria-live="polite" className="text-xs font-semibold text-[var(--muted)]">
      {selectedIds.size} selected · {visibleAssets.length} shown
    </p>
    {staleAssets.length ? <div className="grid gap-2 rounded-2xl border border-amber-500/40 bg-amber-500/10 p-3">
      <p className="flex items-center gap-2 text-sm font-bold text-amber-800"><AlertTriangle aria-hidden="true" size={17} />Unavailable current members</p>
      <p className="text-xs text-amber-800">These Assets are no longer active in this Site. Remove them before saving; they cannot be added again here.</p>
      {staleAssets.map((asset) => {
        const retained = selectedIds.has(asset.id);
        const title = asset.nameEn?.trim() || asset.nameTh;
        return <div className="flex min-h-14 items-center gap-3 rounded-xl border border-amber-500/30 bg-[var(--surface)] p-3" key={asset.id}>
          <span className="min-w-0 flex-1">
            <span className="block font-bold text-[var(--ink)]">{title} <span className="font-mono text-xs text-amber-700">{asset.code || "No code"}</span></span>
            <span className="mt-1 block text-xs text-amber-800">{retained ? "Must be removed before saving" : "Will be removed when saved"}</span>
          </span>
          <button
            className="inline-flex min-h-11 items-center gap-1 rounded-xl border border-amber-600/40 px-3 text-sm font-bold text-amber-800 disabled:cursor-not-allowed disabled:opacity-60"
            disabled={!retained}
            onClick={() => toggle(asset.id)}
            type="button"
          ><X aria-hidden="true" size={16} />{retained ? "Remove" : "Removed"}</button>
        </div>;
      })}
    </div> : null}
    <div className="max-h-96 overflow-auto rounded-xl border border-[var(--line)]">
      {visibleAssets.length ? (
        <table className="pm-ui-table">
          <thead className="sticky top-0"><tr><th scope="col"><span className="sr-only">เลือก</span></th><th scope="col">Asset Code</th><th scope="col">Asset Name</th><th scope="col">Zone</th></tr></thead>
          <tbody>
            {visibleAssets.map((asset) => {
              const title = asset.nameEn?.trim() || asset.nameTh;
              return <tr className="hover:bg-[var(--soft)]" key={asset.id}>
                <td><input aria-label={title + (asset.code ? " · " + asset.code : "")} checked={selectedIds.has(asset.id)} className="size-5 accent-[var(--primary)]" onChange={() => toggle(asset.id)} type="checkbox" /></td>
                <td className="font-semibold">{asset.code || "—"}</td>
                <td>
                  <strong>{title}</strong>
                  {asset.nameTh && asset.nameTh !== title ? <span className="pm-work-secondary">{asset.nameTh}</span> : null}
                  <span className="pm-work-secondary">{[asset.typeName, asset.operatingStatus].filter(Boolean).join(" · ")}</span>
                </td>
                <td>{asset.zoneName || "—"}</td>
              </tr>;
            })}
          </tbody>
        </table>
      ) : <p className="px-3 py-8 text-center text-sm text-[var(--muted)]">No Assets match this search.</p>}
    </div>
  </fieldset>;
}
