import { WorkspaceArtwork } from "../../../components/workspace-artwork";
import { ExternalLink, Link2, ShieldCheck } from "lucide-react";
import { headers } from "next/headers";
import Link from "next/link";
import { redirect } from "next/navigation";
import QRCode from "qrcode";
import { InventoryHeading } from "../inventory-heading";
import "../inventory-workspace.css";
import { PublicIssueLinkActions } from "../../../components/store/public-issue-link-actions";
import { db } from "../../../lib/db";
import { getPlantStoreIssueUrl } from "../../../lib/public-url";
import { requireUser } from "../../../lib/session";
import { canUseUserPermission, PermissionKey } from "../../../modules/auth/site-admin-permissions";
import { resolveStorePageScope } from "../../../modules/store/store-page-scope";

type PageQuery = { organizationId?: string; plantId?: string };

export default async function PublicIssueManagementPage({ searchParams }: { searchParams: Promise<PageQuery> }) {
  const user = await requireUser();
  const allowed = [
    PermissionKey.MANAGE_SPARE_PARTS,
    PermissionKey.VIEW_STORE_STOCK,
    PermissionKey.CREATE_STORE_ISSUE,
    PermissionKey.APPROVE_STORE_ISSUE,
    PermissionKey.ISSUE_STOCK,
    PermissionKey.ENABLE_PUBLIC_STORE_ISSUE,
  ].some((permission) => canUseUserPermission(user, permission));
  if (!allowed) redirect("/dashboardcm");

  const query = await searchParams;
  const scope = await resolveStorePageScope(user, query);
  const plant = await db.plant.findFirstOrThrow({
    where: { id: scope.plant.id, organizationId: scope.organization.id },
    select: {
      id: true,
      name: true,
      inventoryCode: true,
      publicStoreIssueEnabled: true,
    },
  });
  const requestHeaders = await headers();
  const requestUrl = getPlantStoreIssueUrl({
    forwardedHost: requestHeaders.get("x-forwarded-host"),
    forwardedProto: requestHeaders.get("x-forwarded-proto"),
    host: requestHeaders.get("host"),
    vercelUrl: process.env.VERCEL_URL,
  }, plant.inventoryCode ?? scope.plant.code);
  const qrDataUrl = await QRCode.toDataURL(requestUrl, {
    width: 720,
    margin: 2,
    color: { dark: "#0f766e", light: "#ffffff" },
  });
  const ready = Boolean(plant.inventoryCode && plant.publicStoreIssueEnabled);

  return (
    <div className="module-workspace inventory-workspace">
      <div className="print:hidden">
        <InventoryHeading
          artwork="qr"
          title="Issue Public"
          description="ลิงก์และ QR สำหรับเบิกอะไหล่จากหน้างาน"
          route="/dashboardstore/public-issue"
          scope={scope}
          actions={<Link className="dashboard-workspace-control" href={requestUrl} target="_blank" rel="noreferrer"><ExternalLink aria-hidden="true" size={17} /> ดูตัวอย่างหน้าเบิก</Link>}
        />
      </div>
      {!ready ? (
        <p className="rounded-xl bg-amber-50 p-4 text-sm font-semibold text-amber-800 print:hidden" role="status">
          กรุณากำหนด Store Site Code และเปิด Public Store Issue ใน System Settings ก่อนแจก QR
        </p>
      ) : null}
      <div className="inventory-two-columns">
        <section className="dashboard-workspace-panel grid gap-4 print:hidden">
          <h2 className="inventory-section-title"><WorkspaceArtwork name="inventory" placement="icon" />ข้อมูลการเบิกแบบสาธารณะ</h2>
          <dl className="grid gap-3 rounded-xl bg-[var(--soft)] p-4 sm:grid-cols-3">
            <div><dt className="text-xs text-[var(--muted)]">Site</dt><dd className="mt-1 font-semibold">{plant.name}</dd></div>
            <div><dt className="text-xs text-[var(--muted)]">สถานะ</dt><dd className="mt-1"><span className="inventory-pill" data-tone={ready ? "green" : "amber"}>{ready ? "เปิดใช้งาน" : "ยังไม่เปิดใช้งาน"}</span></dd></div>
            <div><dt className="text-xs text-[var(--muted)]">Store Site Code</dt><dd className="mt-1 font-semibold">{plant.inventoryCode ?? "ยังไม่กำหนด"}</dd></div>
          </dl>
          <div className="min-w-0">
            <h3 className="flex items-center gap-2 text-sm font-bold"><Link2 aria-hidden="true" size={17} /> Public issue link</h3>
            <code className="mt-2 block break-all rounded-xl border border-[var(--line)] bg-[var(--soft)] p-3 text-sm">{requestUrl}</code>
          </div>
          <PublicIssueLinkActions enabled={ready} qrDataUrl={qrDataUrl} requestUrl={requestUrl} siteCode={plant.inventoryCode ?? scope.plant.code} />
          <p className="flex items-start gap-2 border-t border-[var(--line)] pt-3 text-sm text-[var(--muted)]">
            <ShieldCheck aria-hidden="true" className="shrink-0" size={17} />
            ลิงก์นี้ใช้เฉพาะคลัง พื้นที่ และใบงาน CM ของไซต์ที่เลือก
          </p>
        </section>
        <section className="dashboard-workspace-panel inventory-qr">
          <p className="text-xl font-extrabold">PowerCare</p>
          <h2 className="text-lg font-bold">เบิกอะไหล่ · {plant.inventoryCode ?? scope.plant.code}</h2>
          <img alt={"QR Code เบิกอะไหล่สาธารณะ " + plant.name} className="aspect-square" src={qrDataUrl} />
          <p className="text-sm text-slate-600">{ready ? "สแกนเพื่อเปิดหน้าเบิกอะไหล่" : "ไซต์นี้ยังไม่เปิดให้เบิกผ่าน QR"}</p>
        </section>
      </div>
    </div>
  );
}
