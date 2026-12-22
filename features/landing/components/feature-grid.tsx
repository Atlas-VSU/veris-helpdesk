"use client";

import { useEffect, useRef } from "react";
import { features } from "../data/features";
import { FeatureCard } from "./feature-card";
import styles from "./landing.module.css";

export function FeatureGrid() {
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

  return (
    <section ref={grid} aria-label="Support features" className={styles.benefits}>
      {features.map((feature) => (
        <FeatureCard key={feature.scene} {...feature} />
      ))}
    </section>
  );
}
