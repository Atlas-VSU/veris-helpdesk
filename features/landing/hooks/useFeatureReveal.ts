import { useEffect, useRef } from "react";
import styles from "../components/landing.module.css";

export function useFeatureReveal() {
  const grid = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!("IntersectionObserver" in window) || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add(styles.entered);
        observer.unobserve(entry.target);
      }
    });
    grid.current?.querySelectorAll("[data-reveal]").forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  return grid;
}
