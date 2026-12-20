"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";

export function PmMetricCarousel({ children }: { children: ReactNode }) {
  const carouselRef = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    const carousel = carouselRef.current;
    if (!carousel || !window.matchMedia("(max-width: 639px)").matches) return;

    const initialCard = carousel.querySelector<HTMLElement>("[data-pm-metric-initial]");
    if (!initialCard) return;

    const carouselRect = carousel.getBoundingClientRect();
    const cardRect = initialCard.getBoundingClientRect();
    const centeredLeft =
      carousel.scrollLeft +
      cardRect.left -
      carouselRect.left -
      (carousel.clientWidth - cardRect.width) / 2;

    carousel.scrollTo({ left: centeredLeft, behavior: "auto" });
  }, []);

  return (
    <section
      aria-label="สรุปสถานะ PM"
      className="dashboard-workspace-metrics pm-workspace-metrics"
      data-pm-metrics-carousel
      ref={carouselRef}
    >
      {children}
    </section>
  );
}
