import { AppShell } from "./app-shell";

export function AuthenticatedRouteShell({
  children,
}: {
  children: React.ReactNode;
}) {
  return <AppShell>{children}</AppShell>;
}

export function ModuleRouteShell({ children }: { children: React.ReactNode }) {
  return <AppShell moduleWorkspace>{children}</AppShell>;
}
