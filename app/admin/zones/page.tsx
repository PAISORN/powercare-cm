import { WorkspaceArtwork } from "../../../components/workspace-artwork";
import { redirect } from "next/navigation";
import { AdminScopeHiddenFields, AdminSiteScopeSelector } from "../../../components/admin-site-scope-selector";
import { db } from "../../../lib/db";
import { cacheTags, revalidateCmData } from "../../../lib/query-cache";
import { requireUser } from "../../../lib/session";
import { canManageZone } from "../../../modules/auth/permission";
import { recordAudit } from "../../../modules/audit/audit-service";
import { adminScopeSearchFromFormData, resolveAdminSiteScope } from "../../../modules/admin/admin-site-scope";

async function createZone(formData: FormData) {
  "use server";
  const user = await requireUser();
  if (!canManageZone(user)) redirect("/dashboardcm");
  const scope = await resolveAdminSiteScope(user, adminScopeSearchFromFormData(formData));
  const name = String(formData.get("name") ?? "").trim();
  const redirectTo = zoneRedirect(scope);
  if (!name) redirect(redirectTo);
  const zone = await db.zone.create({ data: { name, active: true, plantId: scope.plant.id } });
  await recordAudit({
    actorId: user.id,
    organizationId: scope.organization.id,
    plantId: scope.plant.id,
    entityType: "Zone",
    entityId: zone.id,
    action: "CREATE_ZONE",
    after: { name: zone.name, active: zone.active },
  });
  revalidateCmData([cacheTags.zones, cacheTags.dashboardSummary]);
  redirect(redirectTo);
}

async function setZoneActive(formData: FormData) {
  "use server";
  const user = await requireUser();
  if (!canManageZone(user)) redirect("/dashboardcm");
  const scope = await resolveAdminSiteScope(user, adminScopeSearchFromFormData(formData));
  const id = String(formData.get("id"));
  const active = String(formData.get("active")) === "true";
  const before = await db.zone.findFirstOrThrow({
    where: { id, plantId: scope.plant.id },
  });
  const zone = await db.zone.update({ where: { id }, data: { active } });
  await recordAudit({
    actorId: user.id,
    organizationId: scope.organization.id,
    plantId: scope.plant.id,
    entityType: "Zone",
    entityId: zone.id,
    action: active ? "ACTIVATE_ZONE" : "DEACTIVATE_ZONE",
    before: { name: before.name, active: before.active },
    after: { name: zone.name, active: zone.active },
  });
  revalidateCmData([cacheTags.zones, cacheTags.dashboardSummary]);
  redirect(zoneRedirect(scope));
}

async function deleteZone(formData: FormData) {
  "use server";
  const user = await requireUser();
  if (!canManageZone(user)) redirect("/dashboardcm");
  const scope = await resolveAdminSiteScope(user, adminScopeSearchFromFormData(formData));
  const id = String(formData.get("id"));
  const before = await db.zone.findFirstOrThrow({
    where: { id, plantId: scope.plant.id },
    include: { _count: { select: { works: true } } },
  });
  if (before._count.works > 0) redirect(`${zoneRedirect(scope)}&deleteError=1`);
  await db.zone.delete({ where: { id } });
  await recordAudit({
    actorId: user.id,
    organizationId: scope.organization.id,
    plantId: scope.plant.id,
    entityType: "Zone",
    entityId: id,
    action: "DELETE_ZONE",
    before: { name: before.name, active: before.active },
  });
  revalidateCmData([cacheTags.zones, cacheTags.dashboardSummary]);
  redirect(zoneRedirect(scope));
}

export default async function AdminZonesPage({ searchParams }: { searchParams: Promise<{ deleteError?: string; organizationId?: string; plantId?: string }> }) {
  const user = await requireUser();
  if (!canManageZone(user)) redirect("/dashboardcm");
  const query = await searchParams;
  const scope = await resolveAdminSiteScope(user, query);
  const zones = await db.zone.findMany({
    where: { OR: [{ plantId: scope.plant.id }, { plantId: null }] },
    orderBy: { name: "asc" },
    include: { _count: { select: { works: true } } },
  });

  return (
    <>
      <div className="mb-6">
        <AdminSiteScopeSelector
          scope={scope}
          title="Zone scope"
          description="Zone ถูกแยกตาม Site เพราะแต่ละโรงงาน/พื้นที่ใช้งานไม่เหมือนกัน"
        />
      </div>
      <h1 className="text-3xl font-bold"><WorkspaceArtwork name="settings" placement="title" />Zones</h1>
      <form action={createZone} className="mt-6 flex flex-wrap gap-3">
        <AdminScopeHiddenFields scope={scope} />
        <label data-form-field>
          <span data-field-caption>Zone name</span>
          <input name="name" required placeholder="Zone name" className="rounded-md border p-3 text-black" data-form-control />
        </label>
        <button className="rounded-md bg-[var(--primary)] px-4 py-2 text-white">เพิ่ม Zone</button>
      </form>
      {query.deleteError === "1" ? (
        <p className="mt-4 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm font-semibold text-red-700 dark:text-red-300">
          ไม่สามารถลบ Zone ที่เคยถูกใช้กับงานได้ ให้ปิดใช้งานแทน
        </p>
      ) : null}
      <div className="mt-6 grid gap-2">
        {zones.map((zone) => {
          const shared = zone.plantId === null;

          return (
          <div key={zone.id} className="grid gap-3 rounded-md border border-[var(--line)] bg-[var(--surface)] p-4 md:grid-cols-[1fr_auto_auto_auto]">
            <span>{zone.name}</span>
            <span>
              {zone.active ? "active" : "inactive"} · used {zone._count.works}
              {shared ? " · shared default" : ""}
            </span>
            <form action={setZoneActive}>
              <AdminScopeHiddenFields scope={scope} />
              <input name="id" type="hidden" value={zone.id} />
              <input name="active" type="hidden" value={zone.active ? "false" : "true"} />
              <button className="rounded-md border border-[var(--line)] px-3 py-1 disabled:opacity-40" disabled={shared}>
                {zone.active ? "ปิดใช้งาน" : "เปิดใช้งาน"}
              </button>
            </form>
            <form action={deleteZone}>
              <AdminScopeHiddenFields scope={scope} />
              <input name="id" type="hidden" value={zone.id} />
              <button className="rounded-md border border-red-500/40 px-3 py-1 text-red-700 disabled:opacity-40" disabled={shared || zone._count.works > 0}>
                ลบ
              </button>
            </form>
          </div>
          );
        })}
      </div>
    </>
  );
}

function zoneRedirect(scope: { organization: { id: string }; plant: { id: string } }) {
  return `/admin/zones?organizationId=${encodeURIComponent(scope.organization.id)}&plantId=${encodeURIComponent(scope.plant.id)}`;
}
