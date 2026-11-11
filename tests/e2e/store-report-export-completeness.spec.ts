import { expect, test } from "@playwright/test";
import * as XLSX from "xlsx";
import { db } from "../../lib/db";
import { tmpdir } from "node:os";
import { join } from "node:path";

test.afterAll(async () => { await db.$disconnect(); });

test("exports every picker item, including unused/receive-only/no-stock items and hidden selections", async ({ page }) => {
  test.setTimeout(180_000);
  if (!process.env.DATABASE_URL?.startsWith("file:./e2e-")) throw new Error("Disposable E2E database required");
  const user = await db.user.findUniqueOrThrow({ where: { username: "site-admin" } });
  // Seed accounts intentionally require an explicit grant for Store reporting.
  await db.userPermissionOverride.upsert({
    where: { userId_permissionKey: { userId: user.id, permissionKey: "view_store_reports" } },
    create: { userId: user.id, permissionKey: "view_store_reports", decision: "ALLOW" },
    update: { decision: "ALLOW" },
  });
  const plantId = user.plantId!;
  const organizationId = user.organizationId!;
  const store = await db.store.findFirstOrThrow({ where: { plantId, active: true } });
  const fixture = [];
  for (const name of ["Unused", "ReceiveOnly", "Unstocked"]) {
    const part = await db.sparePart.create({ data: { organizationId, plantId, code: `EXPORT-${name}`, name: `Export QA ${name}`, unit: "PCS" } });
    fixture.push(part);
    if (name !== "Unstocked") await db.storeStock.create({ data: { organizationId, plantId, storeId: store.id, sparePartId: part.id, quantity: 0 } });
    if (name === "ReceiveOnly") await db.stockMovement.create({ data: { organizationId, plantId, storeId: store.id, sparePartId: part.id, movementType: "RECEIVE", quantityChange: 5, occurredAt: new Date("2026-09-01T12:00:00+07:00") } });
  }
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("console", message => { if (message.type() === "error") errors.push(message.text()); });
  await page.goto("/login");
  await page.getByPlaceholder("Username").fill("site-admin");
  await page.getByPlaceholder("Password").fill("password1234");
  await page.getByRole("button", { name: "เข้าสู่ระบบ", exact: true }).click();
  await expect(page).toHaveURL(/\/dashboardcm/);
  await page.goto(`/dashboardstore/reports?organizationId=${organizationId}&plantId=${plantId}&startDate=2026-09-01&endDate=2026-09-02`);
  await expect(page.getByRole("heading", { name: "Export Store Report" })).toBeVisible();
  const form = page.locator('form[action="/dashboardstore/reports/export"]');
  const readExport = async () => {
    const query = await form.evaluate(element => new URLSearchParams([...new FormData(element as HTMLFormElement)].map(([key, value]) => [key, String(value)])).toString());
    const response = await page.request.get(`/dashboardstore/reports/export?${query}&format=xlsx`);
    expect(response.status()).toBe(200);
    const workbook = XLSX.read(await response.body(), { type: "buffer" });
    return XLSX.utils.sheet_to_json(workbook.Sheets[workbook.SheetNames[0]], { range: 4 }) as Array<Record<string, string | number>>;
  };
  const allRows = await readExport();
  const expectedItems = await db.sparePart.findMany({ where: { plantId, active: true } });
  const actualCodes = new Set(allRows.map(row => row["Item Code"]).filter(Boolean));
  expect([...actualCodes].sort()).toEqual(expectedItems.map(part => part.itemCode || part.code).sort());
  console.log(`Export coverage: ${actualCodes.size}/${expectedItems.length} active master items; ${allRows.filter(row => row["Item Code"]).length} item/store rows`);
  for (const part of fixture) expect(allRows.find(row => row["Item Code"] === part.code)).toMatchObject({ "Issued Quantity": 0 });
  expect(allRows.find(row => row["Item Code"] === "EXPORT-ReceiveOnly")).toMatchObject({ "Received Quantity": 5 });
  await page.getByRole("checkbox", { name: /Export QA Unused/ }).check();
  await page.getByRole("searchbox", { name: "ค้นหารายการ" }).fill("Export QA Unstocked");
  await page.getByRole("checkbox", { name: /Export QA Unstocked/ }).check();
  const selectedRows = await readExport();
  expect(selectedRows.map(row => row["Item Code"]).filter(Boolean).sort()).toEqual(["EXPORT-Unstocked", "EXPORT-Unused"].sort());
  expect(selectedRows[0]).not.toHaveProperty("Unit Price");
  expect(selectedRows[0]).not.toHaveProperty("Total Value");
  const pdfQuery = await form.evaluate(element => new URLSearchParams([...new FormData(element as HTMLFormElement)].map(([key, value]) => [key, String(value)])).toString());
  const printable = await page.request.get(`/dashboardstore/reports/export?${pdfQuery}&format=pdf`);
  expect(printable.status()).toBe(200);
  const html = await printable.text();
  expect(html).toContain("EXPORT-Unstocked");
  expect(html).toContain("EXPORT-Unused");
  expect(html).not.toContain("Unit Price");
  await page.screenshot({ path: join(tmpdir(), "powercare-store-export-desktop.png"), fullPage: false });
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.locator(".app-workspace")).toHaveCSS("margin-left", "0px");
  await expect.poll(() => form.evaluate(element => {
    const bounds = element.getBoundingClientRect();
    return bounds.left >= 0 && bounds.right <= innerWidth;
  })).toBe(true);
  await page.screenshot({ path: join(tmpdir(), "powercare-store-export-mobile.png"), fullPage: false });
  expect(errors).toEqual([]);
});
