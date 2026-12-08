"use client";
import { useEffect, useRef } from "react";

export default function SakuraCursorTrail() {
  const lastRenderTime = useRef(0);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const isCoarsePointer = window.matchMedia("(pointer: coarse)").matches;
    if (prefersReducedMotion || isCoarsePointer) return;

    const activeTimers = new Set<ReturnType<typeof setTimeout>>();
    const activePetals = new Set<HTMLSpanElement>();

    const handleMouseMove = (e: MouseEvent) => {
      const now = Date.now();
      if (now - lastRenderTime.current < 40) return;
      lastRenderTime.current = now;

      const petal = document.createElement("span");
      petal.classList.add("cursor-trail-petal");
      petal.setAttribute("aria-hidden", "true");

      const size = Math.random() * 10 + 12;
      petal.style.width = `${size}px`;
      petal.style.height = `${size}px`;
      petal.style.left = `${e.pageX}px`;
      petal.style.top = `${e.pageY}px`;

      document.body.appendChild(petal);
      activePetals.add(petal);

      const timer = setTimeout(() => {
        petal.remove();
        activePetals.delete(petal);
        activeTimers.delete(timer);
      }, 1000);
      activeTimers.add(timer);
    };

    document.addEventListener("mousemove", handleMouseMove, { passive: true });

    return () => {
      document.removeEventListener("mousemove", handleMouseMove);
      activeTimers.forEach((timer) => clearTimeout(timer));
      activeTimers.clear();
      activePetals.forEach((petal) => petal.remove());
      activePetals.clear();
    };
  }, []);

  return null;
}
