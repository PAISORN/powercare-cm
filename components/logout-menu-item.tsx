"use client";

import { createPortal } from "react-dom";
import { useEffect, useRef, useState } from "react";
import { LogOut, X } from "lucide-react";
import { logoutAction } from "../app/logout/actions";
import { WorkspaceArtwork } from "./workspace-artwork";

export function LogoutMenuItem() {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const cancelRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    cancelRef.current?.focus();

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  const dialog = open ? (
    <div className="fixed inset-0 z-[100] grid place-items-center p-4" data-body-scroll-lock="true" data-logout-dialog>
      <button
        aria-label="Cancel logout"
        className="absolute inset-0 cursor-default bg-[#0d1b3d]/60 backdrop-blur-md"
        onClick={closeDialog}
        type="button"
      />
      <section
        aria-labelledby="logout-dialog-title"
        aria-modal="true"
        className="relative z-10 flex aspect-[5/4] w-[min(92vw,400px)] flex-col justify-between rounded-3xl border border-[var(--line)] bg-[var(--surface-raised)] p-6 shadow-[var(--shadow-raised)] sm:p-7"
        role="dialog"
      >
        <div className="grid grid-cols-[48px_minmax(0,1fr)_44px] items-start gap-4">
          <span className="grid size-12 place-items-center rounded-2xl bg-red-500/12 text-red-500">
            <LogOut aria-hidden="true" size={24} />
          </span>
          <div className="min-w-0 pt-0.5">
            <h2 className="text-2xl font-extrabold leading-tight" id="logout-dialog-title">ออกจากระบบ?</h2>
            <p className="mt-2 text-sm leading-6 text-[var(--muted)]">
              คุณต้องการออกจากระบบ PowerCare ใช่หรือไม่
            </p>
          </div>
          <button
            aria-label="Close logout dialog"
            className="grid size-11 place-items-center rounded-full border border-[var(--line)] bg-[var(--soft)] text-[var(--muted)] transition hover:border-[var(--primary)] hover:text-[var(--primary)]"
            onClick={closeDialog}
            type="button"
          >
            <X aria-hidden="true" size={19} />
          </button>
        </div>
        <div className="mt-7 grid grid-cols-2 gap-3">
          <button
            ref={cancelRef}
            className="min-h-12 w-full rounded-xl border border-[var(--line)] bg-[var(--surface)] px-5 font-bold transition hover:bg-[var(--soft)]"
            onClick={closeDialog}
            type="button"
          >
            ยกเลิก
          </button>
          <form action={logoutAction} className="w-full">
            <button
              aria-label="Confirm logout"
              className="min-h-12 w-full rounded-xl bg-red-600 px-5 font-bold text-white shadow-sm transition hover:bg-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 focus-visible:ring-offset-2"
              type="submit"
            >
              ออกจากระบบ
            </button>
          </form>
        </div>
      </section>
    </div>
  ) : null;

  function closeDialog() {
    setOpen(false);
    triggerRef.current?.focus();
  }

  return (
    <>
      <button
        ref={triggerRef}
        aria-label="Logout"
        className="sidebar-item sidebar-logout"
        onClick={() => setOpen(true)}
        type="button"
      >
        <WorkspaceArtwork name="logout" placement="sidebar" />
        <span>Logout</span>
      </button>
      {mounted && dialog ? createPortal(dialog, document.body) : null}
    </>
  );
}
