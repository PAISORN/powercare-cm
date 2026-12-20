export type WorkspaceArtworkName =
  | "cm" | "pm" | "inventory" | "assets"
  | "work-order" | "clock" | "complete" | "warning"
  | "canceled" | "checklist" | "settings" | "team"
  | "bell" | "search" | "chart" | "qr"
  | "receive" | "issue" | "stock" | "logout" | "location" | "building";

export function WorkspaceArtwork({
  name,
  placement,
}: {
  name: WorkspaceArtworkName;
  placement: "title" | "metric" | "sidebar" | "icon";
}) {
  return (
    <img
      alt=""
      aria-hidden="true"
      className={`workspace-artwork workspace-artwork-${placement}`}
      decoding="async"
      height={128}
      src={`/brand/workspace-icons/${name}.webp`}
      width={128}
    />
  );
}
