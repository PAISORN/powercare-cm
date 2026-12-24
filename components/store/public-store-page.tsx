import Image from "next/image";
import type { ReactNode } from "react";
import { WorkspaceArtwork, type WorkspaceArtworkName } from "../workspace-artwork";
import "./public-store-page.css";

export function PublicStorePage({
  action,
  artwork,
  children,
  compact,
  detail,
  title,
  variant,
}: {
  action?: ReactNode;
  artwork: WorkspaceArtworkName;
  children: ReactNode;
  compact?: boolean;
  detail: string;
  title: string;
  variant?: "issue";
}) {
  return (
    <main className="public-store-page" data-variant={variant}>
      <div className="public-store-container" data-compact={compact || undefined}>
        <div className="public-store-masthead">
          <span className="public-store-brand">
            <Image src="/brand/powercare-mark.png" alt="" width={34} height={34} />
            <span className="public-store-wordmark">Power<span>Care</span></span>
          </span>
          {action}
        </div>

        <header className="public-store-heading">
          <WorkspaceArtwork name={artwork} placement="title" />
          <div className="min-w-0">
            <h1>{title}</h1>
            <p>{detail}</p>
          </div>
        </header>

        {children}
      </div>
    </main>
  );
}
