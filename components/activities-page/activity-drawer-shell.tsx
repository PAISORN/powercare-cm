"use client";

import { X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, type ReactNode } from "react";

export function ActivityDrawerShell({ children, closeHref }: { children: ReactNode; closeHref: string }) {
  const drawerRef = useRef<HTMLDialogElement>(null);
  const router = useRouter();

  useEffect(() => {
    const drawer = drawerRef.current;
    if (!drawer) return;
    drawer.showModal();
    return () => drawer.close();
  }, []);

  return (
    <dialog
      aria-labelledby="activity-action-drawer-title"
      className="activity-action-drawer"
      id="activity-action-drawer"
      onCancel={(event) => {
        event.preventDefault();
        router.push(closeHref, { scroll: false });
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) router.push(closeHref, { scroll: false });
      }}
      ref={drawerRef}
    >
      <div className="my-activities-drawer-content">
        <header className="my-activities-drawer-header">
          <h2 id="activity-action-drawer-title">ดำเนินการในหน้านี้</h2>
          <Link aria-label="ปิดรายละเอียดกิจกรรม" className="dashboard-workspace-control" href={closeHref} scroll={false}>
            <X aria-hidden="true" size={19} />
          </Link>
        </header>
        {children}
      </div>
    </dialog>
  );
}
