import { expect, test } from "@playwright/test";

test("technician can open seeded CM work detail", async ({ page }) => {
  await page.goto("/login");
  await page.getByPlaceholder("Username").fill("tech-electrical");
  await page.getByPlaceholder("Password").fill("password1234");
  await page.locator("form button").click();
  await expect(page).toHaveURL(/\/dashboardcm/);

  await page.goto("/work?mode=range&startDate=2026-01-01&endDate=2026-12-31");
  await page.getByRole("textbox", { name: "ค้นหางาน CM" }).fill("CM-2026-06-0001");
  await page.getByRole("button", { name: "ค้นหา", exact: true }).click();
  await page.getByText("CM-2026-06-0001", { exact: true }).click();
  await expect(page.locator(".work-detail-hero").getByText("CM-2026-06-0001", { exact: true })).toBeVisible();
});

test("technician can upload profile photo and see it in work results", async ({ page }) => {
  await page.goto("/login");
  await page.getByPlaceholder("Username").fill("tech-electrical");
  await page.getByPlaceholder("Password").fill("password1234");
  await page.locator("form button").click();
  await expect(page).toHaveURL(/\/dashboardcm/);

  await page.goto("/profile");
  await expect(page.getByRole("heading", { name: "Electrical Technician" })).toBeVisible();
  await page.locator('input[name="profilePhoto"]').setInputFiles({
    name: "profile.png",
    mimeType: "image/png",
    buffer: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/p9sAAAAASUVORK5CYII=", "base64"),
  });
  await page.getByRole("button", { name: "บันทึกรูปโปรไฟล์" }).click();
  await expect(page.getByText("บันทึกรูปโปรไฟล์แล้ว")).toBeVisible();

  await expect(page.getByTestId("sidebar-user-avatar").getByAltText("Electrical Technician profile photo")).toBeVisible();

  await page.goto("/work?mode=range&startDate=2026-01-01&endDate=2026-12-31");
  await page.getByRole("textbox", { name: "ค้นหางาน CM" }).fill("CM-2026-06-0002");
  await page.getByRole("button", { name: "ค้นหา", exact: true }).click();
  await expect(page.getByAltText("Electrical Technician profile photo").first()).toBeVisible();
});
