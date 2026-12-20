import { Search } from "lucide-react";
import type { Metadata } from "next";
import Form from "next/form";
import { PublicStorePage } from "../../../components/store/public-store-page";
import { WorkspaceArtwork } from "../../../components/workspace-artwork";
import { formatThaiMediumDateTime } from "../../../lib/date-time/bangkok-time";
import { db } from "../../../lib/db";
import { StoreIssueStatus } from "../../../modules/store/store-types";
import "../../dashboardstore/inventory-workspace.css";
import "./public-store-tracking.css";

export const metadata: Metadata = {
  title: "ติดตามสถานะใบเบิก | PowerCare",
  icons: { icon: "/brand/powercare-mark.png" },
};

const trackingRoute = "/store/tracking";
const quantity = new Intl.NumberFormat("th-TH", { maximumFractionDigits: 2 });

const issueStatuses: Record<string, { label: string; tone?: "blue" | "green" | "amber" | "red" }> = {
  [StoreIssueStatus.WAITING_ENGINEER_APPROVAL]: { label: "รอ Engineer อนุมัติ", tone: "blue" },
  [StoreIssueStatus.RETURNED_FOR_EDIT]: { label: "ส่งกลับแก้ไข", tone: "amber" },
  [StoreIssueStatus.ENGINEER_REJECTED]: { label: "ไม่อนุมัติ", tone: "red" },
  [StoreIssueStatus.WAITING_STORE_ISSUE]: { label: "รอ Store จ่าย", tone: "blue" },
  [StoreIssueStatus.PARTIALLY_ISSUED]: { label: "จ่ายบางส่วน", tone: "blue" },
  [StoreIssueStatus.ISSUED]: { label: "จ่ายครบแล้ว", tone: "green" },
  [StoreIssueStatus.NOT_ENOUGH_STOCK]: { label: "ของไม่พอ", tone: "amber" },
  [StoreIssueStatus.STORE_REJECTED]: { label: "Store ปฏิเสธ", tone: "red" },
  [StoreIssueStatus.CANCELED]: { label: "ยกเลิก" },
};

export default async function PublicStoreTrackingPage({
  searchParams,
}: {
  searchParams: Promise<{ number?: string | string[] }>;
}) {
  const query = await searchParams;
  const inputNumber = Array.isArray(query.number) ? query.number[0] : query.number;
  const number = inputNumber?.trim().toUpperCase() ?? "";
  const issue = number
    ? await db.sparePartIssue.findUnique({
        where: { number },
        select: {
          number: true,
          status: true,
          requestedAt: true,
          rejectReason: true,
          plant: { select: { name: true, organization: { select: { name: true } } } },
          items: {
            select: {
              id: true,
              lineNumber: true,
              requestedQty: true,
              approvedQty: true,
              issuedQty: true,
              sparePart: { select: { code: true, name: true, unit: true } },
            },
          },
        },
      })
    : null;
  const status = issue && issueStatuses[issue.status];

  return (
    <PublicStorePage
      artwork="search"
      compact
      detail="ใช้เลขที่ใบเบิกที่ได้รับหลังส่งคำขอ"
      title="ติดตามสถานะใบเบิก"
    >
      <div className="public-tracking-content">
        <Form action={trackingRoute} className="public-tracking-search inventory-data-panel issue-form-fields" scroll={false}>
          <label className="block">
            <span className="issue-field-caption">เลขที่ใบเบิก</span>
            <input
              autoCapitalize="characters"
              autoComplete="off"
              className="inventory-input"
              defaultValue={number}
              key={number}
              name="number"
              placeholder="เช่น SI-RTB-2026-07-0001"
              required
              spellCheck={false}
              type="search"
            />
          </label>
          <button className="dashboard-workspace-control dashboard-workspace-control-primary" type="submit">
            <Search aria-hidden="true" size={17} /> ค้นหา
          </button>
        </Form>

        {number && !issue ? (
          <section className="inventory-data-panel public-tracking-panel" aria-label="ผลการค้นหา">
            <h2 className="inventory-section-title">
              <WorkspaceArtwork name="search" placement="icon" />
              ไม่พบเลขที่ใบเบิกนี้
            </h2>
            <p className="mt-2 text-sm text-[var(--muted)]">ตรวจสอบเลขที่ <strong className="break-all">{number}</strong> แล้วค้นหาอีกครั้ง</p>
          </section>
        ) : null}

        {issue ? (
          <>
            <section className="inventory-data-panel public-tracking-panel" aria-label="รายละเอียดใบเบิก">
              <header className="public-tracking-summary">
                <div className="min-w-0">
                  <p className="public-tracking-label">เลขที่ใบเบิก</p>
                  <h2 className="public-tracking-number">{issue.number}</h2>
                </div>
                <span className="inventory-pill" data-tone={status?.tone}>{status?.label ?? issue.status}</span>
              </header>
              <dl className="public-tracking-details">
                <div>
                  <dt className="public-tracking-label">ไซต์</dt>
                  <dd>{[...new Set([issue.plant.organization.name, issue.plant.name])].join(" · ")}</dd>
                </div>
                <div>
                  <dt className="public-tracking-label">วันที่ขอเบิก</dt>
                  <dd><time dateTime={issue.requestedAt.toISOString()}>{formatThaiMediumDateTime(issue.requestedAt)}</time></dd>
                </div>
              </dl>
              {issue.rejectReason ? (
                <div className="public-tracking-note">
                  <p className="font-bold">หมายเหตุ</p>
                  <p className="whitespace-pre-wrap">{issue.rejectReason}</p>
                </div>
              ) : null}
            </section>

            <section className="inventory-data-panel public-tracking-panel" aria-labelledby="public-tracking-items">
              <header className="public-tracking-summary">
                <h2 className="inventory-section-title" id="public-tracking-items">
                  <WorkspaceArtwork name="inventory" placement="icon" />
                  รายการในใบเบิก
                </h2>
                <span className="public-tracking-label">{quantity.format(issue.items.length)} รายการ</span>
              </header>
              {issue.items.length ? (
                <ul className="public-tracking-items">
                  {issue.items.map((item) => (
                    <li className="public-tracking-item" key={item.id}>
                      <div className="min-w-0">
                        <p className="font-bold">{item.sparePart.name}</p>
                        <p className="public-tracking-label">
                          {item.sparePart.code}{item.lineNumber ? " · " + item.lineNumber : ""}
                        </p>
                      </div>
                      <div className="public-tracking-quantity">
                        <p className="public-tracking-label">จ่ายแล้ว / {item.approvedQty == null ? "ขอเบิก" : "อนุมัติ"}</p>
                        <p className="font-bold tabular-nums">
                          {quantity.format(Number(item.issuedQty ?? 0))} / {quantity.format(Number(item.approvedQty ?? item.requestedQty))} {item.sparePart.unit}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              ) : <p className="mt-2 text-sm text-[var(--muted)]">ใบเบิกนี้ยังไม่มีรายการ</p>}
            </section>
          </>
        ) : null}
      </div>
    </PublicStorePage>
  );
}
