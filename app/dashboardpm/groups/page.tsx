import { AlertTriangle, Plus, Save, Trash2 } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AdminScopeHiddenFields } from "../../../components/admin-site-scope-selector";
import { PmGroupAssetPicker, type PmGroupAssetOption } from "../../../components/pm/pm-group-asset-picker";
import { PmRouteShell } from "../../../components/pm/pm-route-shell";
import { PmGroupDirectory } from "../../../components/pm/pm-group-directory";
import { PreserveListPositionForm, RestoreListPosition } from "../../../components/preserve-list-position";
import { WorkspaceArtwork } from "../../../components/workspace-artwork";
import { requireUser } from "../../../lib/session";
import { canManagePmGroups } from "../../../modules/auth/permission";
import {
  createPmGroup,
  deleteUnusedPmGroup,
  listEligiblePmGroupAssets,
  listPmGroups,
  setPmGroupActive,
  updatePmGroup,
} from "../../../modules/pm/pm-group-service";
import { resolvePmPageScope } from "../../../modules/pm/pm-page-scope";
import "../pm-workspaces.css";

type Query = { organizationId?: string; plantId?: string; saved?: string; error?: string; groupId?: string; create?: string };

async function resolveAction(formData: FormData) {
  const user = await requireUser();
  if (!canManagePmGroups(user)) redirect("/dashboardpm");
  const scope = await resolvePmPageScope(user, {
    organizationId: String(formData.get("organizationId") ?? ""),
    plantId: String(formData.get("plantId") ?? ""),
  });
  return { user, scope, serviceScope: { organizationId: scope.organization.id, plantId: scope.plant.id } };
}

function assetIds(formData: FormData) {
  return formData.getAll("assetIds").map(String);
}

async function createGroup(formData: FormData) {
  "use server";
  const { user, scope, serviceScope } = await resolveAction(formData);
  let groupId: string;
  try {
    const group = await createPmGroup(user, { ...serviceScope, code: String(formData.get("code") ?? ""), name: String(formData.get("name") ?? ""), assetIds: assetIds(formData) });
    groupId = group.id;
  } catch (error) { redirect(groupUrl(scope, { create: "1", error: errorMessage(error) })); }
  redirect(groupUrl(scope, { groupId, saved: "created" }));
}

async function saveGroup(formData: FormData) {
  "use server";
  const { user, scope, serviceScope } = await resolveAction(formData);
  const groupId = String(formData.get("groupId") ?? "");
  try {
    await updatePmGroup(user, {
      ...serviceScope,
      groupId,
      code: String(formData.get("code") ?? ""),
      name: String(formData.get("name") ?? ""),
      assetIds: assetIds(formData),
    });
  } catch (error) { redirect(groupUrl(scope, { groupId, error: errorMessage(error) })); }
  redirect(groupUrl(scope, { groupId, saved: "updated" }));
}

async function changeGroupState(formData: FormData) {
  "use server";
  const { user, scope, serviceScope } = await resolveAction(formData);
  const groupId = String(formData.get("groupId") ?? "");
  try { await setPmGroupActive(user, { ...serviceScope, groupId, active: formData.get("active") === "true" }); }
  catch (error) { redirect(groupUrl(scope, { groupId, error: errorMessage(error) })); }
  redirect(groupUrl(scope, { groupId, saved: "state" }));
}

async function removeGroup(formData: FormData) {
  "use server";
  const { user, scope, serviceScope } = await resolveAction(formData);
  try { await deleteUnusedPmGroup(user, { ...serviceScope, groupId: String(formData.get("groupId") ?? "") }); }
  catch (error) { redirect(groupUrl(scope, { error: errorMessage(error) })); }
  redirect(groupUrl(scope, { saved: "removed" }));
}

export default async function PmGroupsPage({ searchParams }: { searchParams: Promise<Query> }) {
  const user = await requireUser();
  if (!canManagePmGroups(user)) redirect("/dashboardpm");
  const query = await searchParams;
  const scope = await resolvePmPageScope(user, query);
  const serviceScope = { organizationId: scope.organization.id, plantId: scope.plant.id };
  const [groups, assets] = await Promise.all([listPmGroups(user, serviceScope), listEligiblePmGroupAssets(user, serviceScope)]);
  const options: PmGroupAssetOption[] = assets.map((asset) => ({
    id: asset.id, code: asset.code, nameTh: asset.nameTh, nameEn: asset.nameEn,
    typeName: asset.assetType?.nameTh ?? asset.assetClass?.nameTh ?? "ไม่ระบุประเภท",
    zoneName: asset.zone?.name ?? null, operatingStatus: asset.operatingStatus,
  }));
  const eligibleAssetIds = new Set(options.map((asset) => asset.id));

  const creating = query.create === "1";
  const group = creating ? undefined : groups.find((item) => item.id === query.groupId) ?? groups[0];
  const storageKey = "pm-groups:" + scope.plant.id;
  const position = { storageKey, targetId: "pm-group-editor" };

  return (
    <div className="module-workspace">
      <RestoreListPosition enabled={Boolean(query.saved || query.error)} storageKey={storageKey} />
      <PmRouteShell
        artwork="team" canManageGroups currentPage="groups" description="จัดกลุ่มเครื่องจักรสำหรับงาน PM ของไซต์"
        scope={scope} scopeAction="/dashboardpm/groups" title="PM Groups"
        actions={<Link className="dashboard-workspace-control dashboard-workspace-control-primary" href={groupUrl(scope, { create: "1" })} scroll={false}><Plus aria-hidden="true" size={17} />Create PM Group</Link>}
      />
      {query.saved ? <p className="rounded-xl bg-emerald-50 p-4 text-sm font-bold text-emerald-700" role="status">PM Group saved.</p> : null}
      {query.error ? <p className="rounded-xl bg-red-50 p-4 text-sm font-bold text-red-700" role="alert">{query.error}</p> : null}
      <div className="pm-ui-split">
        <PmGroupDirectory selectedId={group?.id} entries={groups.map((item) => ({
          id: item.id, code: item.code, name: item.name, active: item.active,
          count: item.assets.length, href: groupUrl(scope, { groupId: item.id }),
        }))} />
        <section className="dashboard-workspace-panel" id="pm-group-editor" aria-label="PM Group details">
          {creating ? (
            <PreserveListPositionForm {...position} action={createGroup} className="grid gap-4" key="create">
              <h2 className="pm-ui-title"><WorkspaceArtwork name="team" placement="icon" />Create PM Group</h2>
              <AdminScopeHiddenFields scope={scope} />
              <div className="grid gap-4 sm:grid-cols-2">
                <TextField label="Code" name="code" placeholder="e.g. BOILER-PUMP" required />
                <TextField label="Name" name="name" placeholder="Boiler pumps" required />
              </div>
              <PmGroupAssetPicker assets={options} />
              <div className="flex flex-wrap justify-end gap-2">
                <Link className="dashboard-workspace-control" href={groupUrl(scope, {})} scroll={false}>ยกเลิก</Link>
                <button className="dashboard-workspace-control dashboard-workspace-control-primary" type="submit">Create group</button>
              </div>
            </PreserveListPositionForm>
          ) : group ? (
            <div key={group.id}>
              <div className="flex flex-wrap items-center gap-3">
                <h2 className="pm-ui-title"><WorkspaceArtwork name="settings" placement="icon" />{group.code} · {group.name}</h2>
                <span className="pm-ui-badge" data-tone={group.active ? "green" : "amber"}>{group.active ? "Active" : "Inactive"}</span>
                {!group.assets.length ? <span className="pm-ui-badge" data-tone="amber"><AlertTriangle aria-hidden="true" size={15} />&nbsp;Empty group</span> : null}
              </div>
              <PreserveListPositionForm {...position} action={saveGroup} className="mt-4 grid gap-4" id="pm-group-edit-form">
                <AdminScopeHiddenFields scope={scope} />
                <input name="groupId" type="hidden" value={group.id} />
                <div className="grid gap-4 sm:grid-cols-2">
                  <TextField defaultValue={group.code} disabled={Boolean(group.firstUsedAt)} label="Code" name="code" required />
                  {group.firstUsedAt ? <input name="code" type="hidden" value={group.code} /> : null}
                  <TextField defaultValue={group.name} label="Name" name="name" required />
                </div>
                {group.firstUsedAt ? <p className="text-xs text-[var(--muted)]">Code locked after use</p> : null}
                <PmGroupAssetPicker
                  assets={options}
                  defaultSelectedIds={group.assets.map((membership) => membership.assetId)}
                  staleAssets={group.assets.filter((membership) => !eligibleAssetIds.has(membership.assetId)).map(({ asset }) => ({
                    id: asset.id, code: asset.code, nameTh: asset.nameTh, nameEn: asset.nameEn,
                    typeName: asset.assetType?.nameTh ?? asset.assetClass?.nameTh ?? "ไม่ระบุประเภท",
                    zoneName: asset.zone?.name ?? null, operatingStatus: asset.operatingStatus,
                  }))}
                />
              </PreserveListPositionForm>
              <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[var(--line)] pt-4">
                <PreserveListPositionForm {...position} action={changeGroupState}>
                  <AdminScopeHiddenFields scope={scope} />
                  <input name="groupId" type="hidden" value={group.id} />
                  <input name="active" type="hidden" value={group.active ? "false" : "true"} />
                  <button className="dashboard-workspace-control" type="submit">{group.active ? "Deactivate" : "Reactivate"}</button>
                </PreserveListPositionForm>
                <PreserveListPositionForm {...position} action={removeGroup}>
                  <AdminScopeHiddenFields scope={scope} />
                  <input name="groupId" type="hidden" value={group.id} />
                  <button className="dashboard-workspace-control text-red-700" type="submit">
                    <Trash2 aria-hidden="true" size={16} />{group._count.snapshots ? "Deactivate used group" : "Delete group"}
                  </button>
                </PreserveListPositionForm>
                <button className="dashboard-workspace-control dashboard-workspace-control-primary ml-auto" form="pm-group-edit-form" type="submit"><Save aria-hidden="true" size={17} />Save changes</button>
              </div>
            </div>
          ) : <p className="dashboard-workspace-empty">กด Create PM Group เพื่อเพิ่มกลุ่มแรก</p>}
        </section>
      </div>
    </div>
  );
}

function TextField({ label, ...props }: React.InputHTMLAttributes<HTMLInputElement> & { label: string }) {
  return <label className="grid gap-1 text-sm font-bold" data-form-field><span data-field-caption>{label}</span><input {...props} className="min-h-12 rounded-2xl border border-[var(--line)] bg-[var(--soft)] px-3 text-[var(--ink)] disabled:cursor-not-allowed disabled:opacity-60" data-form-control placeholder=" " /></label>;
}

function groupUrl(scope: { organization: { id: string }; plant: { id: string } }, message: Omit<Query, "organizationId" | "plantId">) {
  const params = new URLSearchParams({ organizationId: scope.organization.id, plantId: scope.plant.id });
  if (message.saved) params.set("saved", message.saved);
  if (message.error) params.set("error", message.error);
  if (message.groupId) params.set("groupId", message.groupId);
  if (message.create) params.set("create", message.create);
  return `/dashboardpm/groups?${params}`;
}

function errorMessage(error: unknown) { return error instanceof Error ? error.message : "Unable to save PM Group"; }
