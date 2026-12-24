import { ArrowRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { IssueRequestForm } from "../../../../../components/store/issue-request-form";
import { PublicStorePage } from "../../../../../components/store/public-store-page";
import { WorkspaceArtwork } from "../../../../../components/workspace-artwork";
import { db } from "../../../../../lib/db";
import { storeIssueActionError } from "../../../../../modules/store/store-issue-action-error";
import { parseStoreIssueFormData } from "../../../../../modules/store/store-issue-form-data";
import { createPublicStoreIssue } from "../../../../../modules/store/store-issue-prisma";
import "../../../../dashboardstore/inventory-workspace.css";
import "./public-store-issue.css";

export const metadata: Metadata = {
  title: "สร้างใบเบิก | PowerCare",
  icons: { icon: "/brand/powercare-mark.png" },
};

type PageQuery = { created?: string; error?: string; itemKind?: string };

async function createPublicIssueAction(formData: FormData) {
  "use server";
  const inventoryCode = String(formData.get("inventoryCode") ?? "").trim().toUpperCase();
  const issueInput = parseStoreIssueFormData(formData);
  let created: string | null = null;
  let errorMessage: string | null = null;
  try {
    const result = await createPublicStoreIssue(inventoryCode, {
      ...issueInput,
      issueType: "DIRECT",
      cmWorkNumber: null,
      requesterName: String(formData.get("requesterName") ?? ""),
      requesterDepartment: String(formData.get("requesterDepartment") ?? ""),
      requestedAt: new Date(),
    });
    created = result.number;
  } catch (error) {
    errorMessage = storeIssueActionError(
      error,
      "ไม่สามารถส่งคำขอได้ โปรดตรวจสอบข้อมูล",
    );
  }
  const params = new URLSearchParams(created ? { created } : { error: errorMessage ?? "Unknown error" });
  redirect(`/p/${inventoryCode.toLowerCase()}/store/issue?${params}`);
}

export default async function PublicStoreIssuePage({
  params,
  searchParams,
}: {
  params: Promise<{ plantCode: string }>;
  searchParams: Promise<PageQuery>;
}) {
  const { plantCode } = await params;
  const query = await searchParams;
  const inventoryCode = plantCode.trim().toUpperCase();
  const plant = await db.plant.findFirst({
    where: { inventoryCode, active: true, publicStoreIssueEnabled: true },
    select: {
      id: true,
      name: true,
      organizationId: true,
    },
  });
  if (!plant) notFound();
  const issueHref = `/p/${encodeURIComponent(inventoryCode.toLowerCase())}/store/issue`;
  const trackingHref = query.created
    ? `/store/tracking?number=${encodeURIComponent(query.created)}`
    : "/store/tracking";

  const [stocks, issueZones] = await Promise.all([
    db.storeStock.findMany({
      where: { plantId: plant.id, quantity: { gt: 0 }, store: { active: true }, sparePart: { active: true } },
      include: {
        store: { select: { id: true, code: true, name: true, category: { select: { name: true } } } },
        sparePart: {
          select: {
            id: true,
            code: true,
            itemKind: true,
            itemCode: true,
            name: true,
            unit: true,
            minStock: true,
            type: { select: { name: true } },
            category: { select: { name: true } },
            materialGroup: { select: { name: true } },
          },
        },
      },
      orderBy: [{ store: { name: "asc" } }, { sparePart: { name: "asc" } }],
    }),
    db.storeApplicableZone.findMany({
      where: { plantId: plant.id, active: true, zone: { active: true } },
      select: { code: true, zone: { select: { id: true, name: true } } },
      orderBy: { code: "asc" },
    }),
  ]);

  return (
    <PublicStorePage
      artwork="issue"
      detail={`${plant.name} · ${inventoryCode}`}
      title="สร้างใบเบิก"
      variant="issue"
      action={
          <Link className="public-store-link" href={trackingHref}>
            ติดตามสถานะ <ArrowRight aria-hidden="true" size={17} />
          </Link>
      }
    >
        {query.created ? (
          <section className="inventory-data-panel public-issue-success">
            <WorkspaceArtwork name="complete" placement="title" />
            <h2 className="text-xl font-extrabold">ส่งคำขอเบิกสำเร็จ</h2>
            <p className="text-sm text-[var(--muted)]">เลขที่ใบเบิก</p>
            <p className="break-all font-mono text-lg font-bold">{query.created}</p>
            <div className="flex flex-wrap justify-center gap-2 pt-2">
              <Link className="dashboard-workspace-control dashboard-workspace-control-primary" href={trackingHref}>
                ติดตามสถานะ <ArrowRight aria-hidden="true" size={16} />
              </Link>
              <Link className="dashboard-workspace-control" href={issueHref}>สร้างใบเบิกใหม่</Link>
            </div>
          </section>
        ) : null}

        {query.error ? (
          <p className="rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-3 font-bold text-red-700" role="alert">
            ส่งคำขอไม่สำเร็จ: {query.error}
          </p>
        ) : null}

        {!query.created ? (
          <div className="module-workspace">
              <IssueRequestForm
                action={createPublicIssueAction}
                cmWorks={[]}
                directOnly
                hideHeader
                inventoryLayout
                inventoryCode={inventoryCode}
                initialItemKind={resolveItemKind(query.itemKind)}
                organizationId={plant.organizationId}
                plantId={plant.id}
                issueZones={issueZones.map((item) => ({ ...item.zone, code: item.code }))}
                publicRequester={{}}
                stocks={stocks.map((stock) => ({
                  storeId: stock.storeId,
                  sparePartId: stock.sparePartId,
                  sparePartItemKind: stock.sparePart.itemKind,
                  label: `${stock.store.code} · ${stock.sparePart.code} · ${stock.sparePart.name}`,
                  available: Number(stock.quantity),
                  unit: stock.sparePart.unit,
                  storeCode: stock.store.code,
                  storeName: stock.store.name,
                  storeCategoryName: stock.store.category?.name,
                  sparePartCode: stock.sparePart.code,
                  sparePartName: stock.sparePart.name,
                  sparePartTypeName: stock.sparePart.type?.name,
                  sparePartCategoryName: stock.sparePart.category?.name,
                  sparePartMaterialGroupName: stock.sparePart.materialGroup?.name,
                  itemCode: stock.sparePart.itemCode,
                  stockStatus: buildStoreStockStatus(Number(stock.quantity), Number(stock.sparePart.minStock)),
                }))}
              />
          </div>
        ) : null}
    </PublicStorePage>
  );
}

function resolveItemKind(value?: string): "SPARE_PART" | "CHEMICAL" | "OIL" {
  return value === "CHEMICAL" || value === "OIL" ? value : "SPARE_PART";
}

function buildStoreStockStatus(quantity: number, minStock: number) {
  if (quantity <= 0) return "OUT";
  if (quantity <= minStock) return "LOW";
  return "ENOUGH";
}
