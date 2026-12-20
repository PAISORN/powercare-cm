"use client";

import { useMemo, useState } from "react";
import { AssetSearchField, type RepairAssetOption } from "./asset-search-field";

type ZoneOption = { id: string; name: string };

export function RequestAssetFields({ zones, assets }: { zones: ZoneOption[]; assets: RepairAssetOption[] }) {
  const [zoneId, setZoneId] = useState("");
  const filteredAssets = useMemo(() => assets.filter((asset) => asset.zoneId === zoneId), [assets, zoneId]);

  return <>
    <label className="grid gap-1 text-sm font-bold text-[var(--ink)]" data-form-field><span data-field-caption>Zone/Area</span>
      <select
        className="min-h-12 cursor-pointer rounded-2xl border bg-white p-3 text-black disabled:cursor-not-allowed disabled:opacity-60"
        disabled={!zones.length}
        name="zoneId"
        onChange={(event)=>setZoneId(event.target.value)}
        required
        value={zoneId} data-form-control
      >
        <option value="">{zones.length?"เลือก Zone/Area":"ยังไม่มี Zone/Area สำหรับ Site นี้"}</option>
        {zones.map((zone)=><option key={zone.id} value={zone.id}>{zone.name}</option>)}
      </select>
    </label>
    <AssetSearchField assets={filteredAssets} disabled={!zoneId} key={zoneId||"no-zone"}/>
  </>;
}
