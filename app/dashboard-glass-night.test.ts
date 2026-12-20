import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("night dashboard glass surfaces", () => {
  it("uses the modern workspace for CM and Store without a legacy glass wrapper", () => {
    const cmDashboard = readFileSync("app/dashboardcm/page.tsx", "utf8");
    const storeDashboard = readFileSync("app/dashboardstore/page.tsx", "utf8");

    expect(cmDashboard).toContain('className="powercare-dashboard"');
    expect(storeDashboard).toContain('className="powercare-dashboard"');
  });

  it("keeps the frosted blur behind the night theme selector", () => {
    const styles = readFileSync("app/globals.css", "utf8");
    const glassStart = styles.indexOf("/* Dashboard CM + Store: frosted surfaces");
    const glassEnd = styles.indexOf("/* Asset detail", glassStart);
    const glassStyles = styles.slice(glassStart, glassEnd);

    expect(glassStart).toBeGreaterThan(-1);
    expect(glassStyles).toContain('[data-theme="night"] .dashboard-glass-scope');
    expect(glassStyles).toContain("backdrop-filter: blur(18px) saturate(135%)");
    expect(glassStyles.match(/\[data-theme="night"\]/g)?.length).toBe(5);
  });
});