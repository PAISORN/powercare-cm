import { permanentRedirect, redirect } from "next/navigation";
import { getCurrentUser } from "../../lib/session";
import { RoleName } from "../../modules/cm-work/cm-work-types";

export default async function TrackingPage({ searchParams }: { searchParams: Promise<{ number?: string; plant?: string }> }) {
  const query = await searchParams;
  const user = await getCurrentUser();
  if (user?.role === RoleName.ADMIN) redirect("/dashboardcm");
  const siteCode = user?.plant?.code ?? query.plant ?? "rtb";
  const params = new URLSearchParams();
  if (query.number) params.set("number", query.number);
  const search = params.size ? `?${params.toString()}` : "";
  permanentRedirect(`/p/${encodeURIComponent(siteCode.toLowerCase())}/tracking${search}`);
}
