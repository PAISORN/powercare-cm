"use client";

import { ChevronDown, ChevronUp } from "lucide-react";
import { useCallback, useLayoutEffect, useRef, useState } from "react";

function getScrollDirections(nav: HTMLElement) {
  return { up: nav.scrollTop > 1, down: nav.scrollHeight - nav.clientHeight - nav.scrollTop > 1 };
}

function storeScrollPosition(storageKey: string, position: number) {
  try {
    window.sessionStorage.setItem(storageKey, String(position));
  } catch {
    // The menu remains scrollable when storage is unavailable.
  }
}

export function useSidebarScroll(storageKey: string, enabled = true) {
  const navRef = useRef<HTMLElement>(null);
  const [directions, setDirections] = useState({ up: false, down: false });
  const visibleDirections = useRef(directions);
  const pendingSave = useRef<{ timer: number; position: number } | null>(null);
  const animationFrame = useRef<number | null>(null);

  const cancelScroll = useCallback(() => {
    if (animationFrame.current === null) return;
    window.cancelAnimationFrame(animationFrame.current);
    animationFrame.current = null;
  }, []);

  const updateDirections = useCallback((nav: HTMLElement) => {
    const next = getScrollDirections(nav);
    const current = visibleDirections.current;
    if (current.up === next.up && current.down === next.down) return;
    visibleDirections.current = next;
    setDirections(next);
  }, []);

  const flushSavedPosition = useCallback(() => {
    const save = pendingSave.current;
    if (!save) return;
    window.clearTimeout(save.timer);
    pendingSave.current = null;
    storeScrollPosition(storageKey, save.position);
  }, [storageKey]);

  useLayoutEffect(() => {
    const nav = navRef.current;
    if (!enabled || !nav) return;

    let storedPosition = 0;
    try {
      storedPosition = Number(window.sessionStorage.getItem(storageKey)) || 0;
    } catch {
      // The menu remains scrollable when storage is unavailable.
    }

    let restorePending = true;
    function measure() {
      if (!nav || !nav.clientHeight) return;
      if (restorePending) {
        restorePending = false;
        nav.scrollTop = storedPosition;
      }
      updateDirections(nav);
    }

    measure();
    const observer = typeof ResizeObserver !== "undefined" ? new ResizeObserver(measure) : null;
    observer?.observe(nav);
    if (nav.firstElementChild) observer?.observe(nav.firstElementChild);
    if (!observer) window.addEventListener("resize", measure);
    window.addEventListener("pagehide", flushSavedPosition);
    nav.addEventListener("wheel", cancelScroll, { passive: true });
    nav.addEventListener("pointerdown", cancelScroll, { passive: true });
    nav.addEventListener("keydown", cancelScroll);
    return () => {
      observer?.disconnect();
      if (!observer) window.removeEventListener("resize", measure);
      window.removeEventListener("pagehide", flushSavedPosition);
      nav.removeEventListener("wheel", cancelScroll);
      nav.removeEventListener("pointerdown", cancelScroll);
      nav.removeEventListener("keydown", cancelScroll);
      cancelScroll();
      flushSavedPosition();
    };
  }, [enabled, storageKey, updateDirections, flushSavedPosition, cancelScroll]);

  function handleScroll() {
    const nav = navRef.current;
    if (!nav?.clientHeight) return;
    updateDirections(nav);
    if (pendingSave.current) window.clearTimeout(pendingSave.current.timer);
    pendingSave.current = { position: nav.scrollTop, timer: window.setTimeout(flushSavedPosition, 150) };
  }

  function rememberPosition() {
    const nav = navRef.current;
    if (!nav?.clientHeight) return;
    cancelScroll();
    if (pendingSave.current) window.clearTimeout(pendingSave.current.timer);
    pendingSave.current = null;
    storeScrollPosition(storageKey, nav.scrollTop);
  }

  function scrollMenu(direction: -1 | 1) {
    const nav = navRef.current;
    if (!nav) return;
    cancelScroll();
    const distance = Math.min(280, Math.max(100, Math.round(nav.clientHeight * 0.45)));
    const from = nav.scrollTop;
    const to = Math.max(0, Math.min(from + direction * distance, nav.scrollHeight - nav.clientHeight));
    if (from === to) return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches) {
      nav.scrollTop = to;
      handleScroll();
      return;
    }

    let start: number | undefined;
    const advance = (time: number) => {
      start ??= time;
      const progress = Math.min(1, (time - start) / 360);
      const eased = progress * progress * (3 - 2 * progress);
      nav.scrollTop = from + (to - from) * eased;
      animationFrame.current = progress < 1 ? window.requestAnimationFrame(advance) : null;
      if (progress === 1) handleScroll();
    };
    animationFrame.current = window.requestAnimationFrame(advance);
  }

  return { navRef, directions, handleScroll, rememberPosition, scrollMenu };
}

export function SidebarScrollButtons({ navigationId, up, down, onScroll }: {
  navigationId: string;
  up: boolean;
  down: boolean;
  onScroll: (direction: -1 | 1) => void;
}) {
  return (
    <div className="sidebar-scroll-controls">
      {up ? <button type="button" className="sidebar-scroll-button" aria-controls={navigationId} aria-label="เลื่อนเมนูขึ้น" title="เลื่อนเมนูขึ้น" onClick={() => onScroll(-1)}><ChevronUp aria-hidden="true" size={19} /></button> : null}
      {down ? <button type="button" className="sidebar-scroll-button" aria-controls={navigationId} aria-label="เลื่อนเมนูลง" title="เลื่อนเมนูลง" onClick={() => onScroll(1)}><ChevronDown aria-hidden="true" size={19} /></button> : null}
    </div>
  );
}
