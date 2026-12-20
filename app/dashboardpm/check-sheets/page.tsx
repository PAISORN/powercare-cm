import { Check, LockKeyhole, Pencil, Plus, X } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { buildAssetHierarchy, type AssetBranch } from "../../../components/asset-hierarchy";
import { ConfirmDeleteButton } from "../../../components/confirm-delete-button";
import { PmCheckSheetTree, type PmCheckSheetTreeItem } from "../../../components/pm/pm-check-sheet-tree";
import { PmRouteShell } from "../../../components/pm/pm-route-shell";
import { WorkspaceArtwork } from "../../../components/workspace-artwork";
import TechnicalFieldConfig from "../../../components/technical-field-config";
import { db } from "../../../lib/db";
import { requireUser } from "../../../lib/session";
import { canManagePmPlans, canManagePmGroups } from "../../../modules/auth/permission";
import { resolvePmPageScope } from "../../../modules/pm/pm-page-scope";
import { createPmCheckSheetItem, retirePmCheckSheetItem, updatePmCheckSheetItem } from "../../../modules/pm/pm-check-sheet";
import "../pm-workspaces.css";

type Query = {
  organizationId?: string;
  plantId?: string;
  assetId?: string;
  new?: string;
  editItemId?: string;
  saved?: string;
  deleted?: string;
  error?: string;
};

const inputClass = "min-h-11 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900";

export default async function PmCheckSheetsPage({ searchParams }: { searchParams: Promise<Query> }) {
  const user = await requireUser();
  if (!canManagePmPlans(user)) redirect("/dashboardpm/calendar");
  const query = await searchParams;
  const scope = await resolvePmPageScope(user, query);
  const serviceScope = { organizationId: scope.organization.id, plantId: scope.plant.id };
  const [systems, assets] = await Promise.all([
    db.assetSystem.findMany({ where: { plantId: scope.plant.id }, orderBy: [{ sortOrder: "asc" }, { code: "asc" }] }),
    db.asset.findMany({
      where: { plantId: scope.plant.id, registrationStatus: "ACTIVE" },
      select: {
        id: true,
        parentId: true,
        systemId: true,
        assetLevel: true,
        code: true,
        nameTh: true,
        nameEn: true,
        assetType: {
          select: {
            code: true,
            nameTh: true,
            fields: {
              where: { active: true },
              orderBy: [{ sortOrder: "asc" }, { labelTh: "asc" }],
              select: { id: true, labelTh: true, labelEn: true, dataType: true, unit: true, optionsJson: true, helpText: true, indicatorText: true, required: true, sortOrder: true },
            },
          },
        },
        pmCheckSheetItems: {
          where: { active: true },
          orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
        },
      },
      orderBy: [{ code: "asc" }, { nameTh: "asc" }],
    }),
  ]);
  const hierarchy = buildAssetHierarchy(assets, new Set(assets.map((asset) => asset.id)), new Set(systems.map((system) => system.id)));
  const scopeParams = new URLSearchParams(serviceScope);
  const hrefFor = (assetId: string, extra: Record<string, string> = {}) => {
    const params = new URLSearchParams(scopeParams);
    params.set("assetId", assetId);
    for (const [key, value] of Object.entries(extra)) params.set(key, value);
    return `/dashboardpm/check-sheets?${params}`;
  };
  const toTreeItem = (branch: AssetBranch<(typeof assets)[number]>): PmCheckSheetTreeItem => ({
    id: branch.asset.id,
    code: branch.asset.code ?? "—",
    name: branch.asset.nameTh || branch.asset.nameEn || "ไม่ระบุชื่อ",
    level: branch.asset.assetLevel === "MAIN_ASSET" ? "Main Asset" : branch.asset.assetLevel === "SUB_ASSET" ? "Sub-Asset" : "Part-Asset",
    assetType: branch.asset.assetType ? `${branch.asset.assetType.code} · ${branch.asset.assetType.nameTh}` : "",
    href: hrefFor(branch.asset.id),
    children: branch.children.map(toTreeItem),
  });
  const treeSystems = systems.map((system) => ({
    id: system.id,
    code: system.code,
    name: system.nameTh || system.nameEn || system.code,
    branches: hierarchy.roots.filter((root) => root.asset.systemId === system.id).map(toTreeItem),
  })).filter((system) => system.branches.length);
  const review = hierarchy.review.map((asset) => toTreeItem({ asset, contextOnly: false, children: [] }));
  const selected = query.assetId ? assets.find((asset) => asset.id === query.assetId) : undefined;
  const editingItem = selected?.pmCheckSheetItems.find((item) => item.id === query.editItemId);
  const closeHref = selected ? hrefFor(selected.id) : `/dashboardpm/check-sheets?${scopeParams}`;

  async function createAction(data: FormData) {
    "use server";
    const actor = await requireUser();
    const assetId = String(data.get("assetId") ?? "");
    try {
      await createPmCheckSheetItem(actor, { ...serviceScope, assetId, ...itemInput(data) });
    } catch (error) {
      redirect(pmCheckSheetHref(serviceScope, assetId, { error: errorMessage(error) }));
    }
    redirect(pmCheckSheetHref(serviceScope, assetId, { saved: "created" }));
  }

  async function updateAction(data: FormData) {
    "use server";
    const actor = await requireUser();
    const assetId = String(data.get("assetId") ?? "");
    try {
      await updatePmCheckSheetItem(actor, { ...serviceScope, assetId, itemId: String(data.get("itemId") ?? ""), ...itemInput(data) });
    } catch (error) {
      redirect(pmCheckSheetHref(serviceScope, assetId, { error: errorMessage(error) }));
    }
    redirect(pmCheckSheetHref(serviceScope, assetId, { saved: "updated" }));
  }

  async function deleteAction(data: FormData) {
    "use server";
    const actor = await requireUser();
    const assetId = String(data.get("assetId") ?? "");
    try {
      await retirePmCheckSheetItem(actor, { ...serviceScope, assetId, itemId: String(data.get("itemId") ?? "") });
    } catch (error) {
      redirect(pmCheckSheetHref(serviceScope, assetId, { error: errorMessage(error) }));
    }
    redirect(pmCheckSheetHref(serviceScope, assetId, { deleted: "1" }));
  }

  return <>
    <div className="module-workspace">
      <PmRouteShell artwork="checklist" title="PM Check Sheet" description="จัดการรายการตรวจมาตรฐานและรายการเฉพาะเครื่องจักร" scope={scope} currentPage="check-sheets" canManageGroups={canManagePmGroups(user)} scopeAction="/dashboardpm/check-sheets" />
      {query.saved ? <p className="rounded-xl bg-emerald-50 p-3 text-sm font-bold text-emerald-700" role="status">บันทึก Custom Checklist แล้ว</p> : null}
      {query.deleted ? <p className="rounded-xl bg-emerald-50 p-3 text-sm font-bold text-emerald-700" role="status">ลบ Custom Checklist จากงานใหม่แล้ว โดยประวัติเดิมยังคงอยู่</p> : null}
      {query.error ? <p className="rounded-xl bg-red-50 p-3 text-sm font-bold text-red-700" role="alert">{query.error}</p> : null}
      <div className="pm-ui-split" aria-label="PM Check Sheet Setup">
        <PmCheckSheetTree systems={treeSystems} review={review} selectedAssetId={selected?.id} />
        {selected ? (
          <section className="dashboard-workspace-panel grid gap-3" aria-label="รายการตรวจสำหรับเครื่องจักรที่เลือก">
            <header className="pm-check-asset-heading">
              <WorkspaceArtwork name="assets" placement="title" />
              <div className="min-w-0">
                <h2 className="wrap-anywhere text-xl font-extrabold">{selected.code ?? "—"} · {selected.nameTh}</h2>
                <p className="text-sm text-[var(--muted)]">{selected.assetType ? selected.assetType.code + " · " + selected.assetType.nameTh : "ยังไม่ได้ระบุ Asset Type"}</p>
              </div>
              <Link className="dashboard-workspace-control dashboard-workspace-control-primary" href={hrefFor(selected.id, { new: "1" })} prefetch={false} scroll={false}>
                <Plus aria-hidden="true" size={17} />Add Checklist
              </Link>
            </header>
            <ChecklistTable items={selected.assetType?.fields ?? []} title="Default Checklist" locked />
            <ChecklistTable items={selected.pmCheckSheetItems} title="Custom Checklist" renderActions={(item) => (
              <div className="flex flex-wrap gap-1.5">
                <Link aria-label={"แก้ไข " + item.labelTh} className="dashboard-workspace-control" href={hrefFor(selected.id, { editItemId: item.id })} scroll={false}><Pencil aria-hidden="true" size={16} /></Link>
                <form action={deleteAction}>
                  <input type="hidden" name="assetId" value={selected.id} />
                  <input type="hidden" name="itemId" value={item.id} />
                  <ConfirmDeleteButton label={item.labelTh} compact message={"ยืนยันลบ " + item.labelTh + " ออกจาก PM Check Sheet สำหรับงานใหม่? ใบงานที่สร้างแล้วจะยังใช้ Snapshot เดิม"} />
                </form>
              </div>
            )} />
            <p className="flex items-start gap-2 border-t border-[var(--line)] pt-3 text-xs text-[var(--muted)]">
              <LockKeyhole aria-hidden="true" className="shrink-0" size={15} />
              Default Checklist อ้างอิง Technical Field Templates · PM Work จะเก็บ Snapshot เมื่อถูกสร้าง
            </p>
          </section>
        ) : (
          <section className="dashboard-workspace-panel pm-check-empty">
            <WorkspaceArtwork name="checklist" placement="title" />
            <h2 className="text-lg font-bold">เลือก Asset จาก Assets Tree</h2>
            <p className="text-sm text-[var(--muted)]">ระบบจะแสดง Default และ Custom Checklist ของ Asset นั้น</p>
          </section>
        )}
      </div>
    </div>
    {selected && query.new === "1" ? <ChecklistDrawer title="เพิ่ม Custom Checklist" closeHref={closeHref} action={createAction} assetId={selected.id}/> : null}
    {selected && editingItem ? <ChecklistDrawer title={"แก้ไข " + editingItem.labelTh} closeHref={closeHref} action={updateAction} assetId={selected.id} item={editingItem}/> : null}
  </>;
}

type ChecklistItem = { id: string; labelTh: string; dataType: string; unit: string | null; required: boolean; indicatorText?: string | null };

function ChecklistTable({ items, title, locked, renderActions }: {
  items: ChecklistItem[];
  title: string;
  locked?: boolean;
  renderActions?: (item: ChecklistItem) => ReactNode;
}) {
  const dataTypes: Record<string, string> = { TEXT: "ข้อความ", NUMBER: "ตัวเลข", BOOLEAN: "ใช่ / ไม่ใช่", SELECT: "ตัวเลือก", DATE: "วันที่" };
  return (
    <div className="pm-check-table">
      <h3 className="pm-ui-title">
        <WorkspaceArtwork name={locked ? "checklist" : "work-order"} placement="icon" />{title}
        {locked ? <LockKeyhole aria-label="แก้ไขที่ Template" size={16} /> : null}
      </h3>
      {items.length ? (
        <table aria-label={title} className="pm-ui-table">
          <thead><tr>
            <th scope="col">รายการตรวจ</th>
            <th scope="col">ชนิดข้อมูล</th>
            <th scope="col">หน่วย</th>
            <th scope="col">บังคับกรอก</th>
            {renderActions ? <th scope="col"><span className="sr-only">จัดการ</span></th> : null}
          </tr></thead>
          <tbody>
            {items.map((item, index) => (
              <tr key={item.id}>
                <td><strong>{index + 1}. {item.labelTh}</strong>{item.indicatorText ? <span className="pm-work-secondary">{item.indicatorText}</span> : null}</td>
                <td><span className="pm-ui-badge" data-tone="blue">{dataTypes[item.dataType] ?? item.dataType}</span></td>
                <td>{item.unit || "—"}</td>
                <td>{item.required ? <Check aria-label="บังคับกรอก" className="text-emerald-700" size={19} /> : "—"}</td>
                {renderActions ? <td>{renderActions(item)}</td> : null}
              </tr>
            ))}
          </tbody>
        </table>
      ) : <p className="px-3 py-4 text-sm text-[var(--muted)]">ยังไม่มีรายการตรวจสอบ</p>}
    </div>
  );
}

function ChecklistDrawer({ title, closeHref, action, assetId, item }: { title: string; closeHref: string; action: (data: FormData) => Promise<void>; assetId: string; item?: { id: string; labelTh: string; dataType: string; unit: string | null; optionsJson: string | null; helpText: string | null; indicatorText: string | null; required: boolean } }) {
  return <><Link aria-label="ปิด Checklist drawer" className="fixed inset-0 z-[290] bg-slate-950/30 backdrop-blur-md" href={closeHref} scroll={false}/><aside aria-modal="true" className="fixed inset-y-0 right-0 z-[300] w-full max-w-xl overflow-y-auto border-l border-[var(--line)] bg-[var(--surface)] p-5 shadow-2xl sm:p-7" role="dialog"><div className="flex items-start justify-between gap-4 border-b border-[var(--line)] pb-4"><div><p className="text-sm font-bold text-emerald-700">Custom Checklist</p><h2 className="mt-1 text-2xl font-black">{title}</h2></div><Link aria-label="ปิด" className="grid size-10 place-items-center rounded-full bg-[var(--soft)]" href={closeHref} scroll={false}><X size={18}/></Link></div><form action={action} className="mt-5 grid gap-3"><input type="hidden" name="assetId" value={assetId}/>{item ? <input type="hidden" name="itemId" value={item.id}/> : null}<label className="grid gap-1 text-sm font-bold" data-form-field><span data-field-caption>ชื่อหัวข้อ</span><input className={inputClass} name="labelTh" defaultValue={item?.labelTh ?? ""} required maxLength={200} data-form-control placeholder=" "/></label><label className="grid gap-1 text-sm font-bold">ชนิดข้อมูล<TechnicalFieldConfig initialDataType={item?.dataType} initialOptions={parseOptions(item?.optionsJson)}/></label><label className="grid gap-1 text-sm font-bold" data-form-field><span data-field-caption>หน่วย</span><input className={inputClass} name="unit" defaultValue={item?.unit ?? ""} data-form-control placeholder=" "/></label><label className="grid gap-1 text-sm font-bold" data-form-field><span data-field-caption>คำแนะนำ</span><input className={inputClass} name="helpText" defaultValue={item?.helpText ?? ""} data-form-control placeholder=" "/></label><label className="grid gap-1 text-sm font-bold" data-form-field><span data-field-caption>Indicator</span><textarea className={inputClass} name="indicatorText" defaultValue={item?.indicatorText ?? ""} rows={3} data-form-control placeholder=" "/></label><label className="flex min-h-11 items-center gap-3 rounded-xl border border-slate-200 px-3 text-sm font-bold"><input defaultChecked={item?.required} name="required" type="checkbox"/>บังคับกรอก</label><button className="mt-2 min-h-11 rounded-xl bg-emerald-600 px-4 font-black text-white hover:bg-emerald-700">บันทึก Checklist</button></form></aside></>;
}

function itemInput(data: FormData) {
  return { labelTh: String(data.get("labelTh") ?? ""), dataType: String(data.get("dataType") ?? "TEXT"), unit: String(data.get("unit") ?? ""), options: String(data.get("options") ?? ""), helpText: String(data.get("helpText") ?? ""), indicatorText: String(data.get("indicatorText") ?? ""), required: data.get("required") === "on" };
}

function parseOptions(value: string | null | undefined) {
  try { const parsed = JSON.parse(value ?? "null"); return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === "string") : []; } catch { return []; }
}

function errorMessage(error: unknown) { return error instanceof Error ? error.message : "Unable to save PM Check Sheet"; }

function pmCheckSheetHref(scope: { organizationId: string; plantId: string }, assetId: string, extra: Record<string, string>) {
  const params = new URLSearchParams(scope);
  params.set("assetId", assetId);
  for (const [key, value] of Object.entries(extra)) params.set(key, value);
  return `/dashboardpm/check-sheets?${params}`;
}
