import { expect, test, type Page } from "@playwright/test";

async function signIn(page: Page) {
  await page.goto("/login");
  await page.getByPlaceholder("Username").fill("admin");
  await page.getByPlaceholder("Password").fill("admin1234");
  await page.getByRole("button", { name: "เข้าสู่ระบบ", exact: true }).click();
  await expect(page).toHaveURL(/\/dashboardcm/);
}

test("dashboard shows the current operational overview", async ({ page }) => {
  await signIn(page);
  await expect(page.getByRole("heading", { name: "ภาพรวมงานซ่อมบำรุง CM" })).toBeVisible();
  for (const label of ["KPI Total CM", "KPI New Request", "KPI In Process", "KPI Closed", "KPI Cancel"]) {
    await expect(page.getByRole("button", { name: new RegExp(label) })).toBeVisible();
  }
  for (const heading of ["แนวโน้มงานซ่อมรายเดือน", "สถานะงาน", "ภาระงานตามพื้นที่", "งานที่ต้องติดตาม"]) {
    await expect(page.getByRole("heading", { name: heading })).toBeVisible();
  }
  await page.getByTestId("dashboard-filter-bar").locator("summary").click();
  await expect(page.getByLabel("ประเภทงาน")).toBeVisible();
  await expect(page.getByRole("button", { name: "Default dashboard periods" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Export Report" })).toHaveCount(0);
});

test("dashboard category filter preserves the overview", async ({ page }) => {
  await signIn(page);
  const filter = page.getByTestId("dashboard-filter-bar");
  await filter.locator("summary").click();
  await page.getByLabel("ประเภทงาน").selectOption("mechanical");
  await expect(page).toHaveURL(/category=mechanical/);
  await expect(page.getByLabel("ประเภทงาน")).toHaveValue("mechanical");
  await expect(page.getByRole("heading", { name: "แนวโน้มงานซ่อมรายเดือน" })).toBeVisible();
});

test("dashboard date control exposes current period choices", async ({ page }) => {
  await signIn(page);
  await page.getByTestId("dashboard-filter-bar").locator("summary").click();
  await page.getByRole("button", { name: "Default dashboard periods" }).click();
  await expect(page.getByRole("dialog", { name: "เลือกช่วงวันที่" })).toBeVisible();
});

test("dashboard KPI controls open the matching work filter", async ({ page }) => {
  await signIn(page);
  for (const [label, expected] of [
    ["KPI New Request", /status=NEW/], ["KPI In Process", /statusGroup=IN_PROCESS/],
    ["KPI Closed", /status=CLOSED/], ["KPI Cancel", /status=CANCELED/], ["KPI Total CM", /\/work(?:\?|$)/],
  ] as const) {
    await page.goto("/dashboardcm");
    await page.getByRole("button", { name: new RegExp(label) }).click();
    await expect(page).toHaveURL(expected);
  }
});
