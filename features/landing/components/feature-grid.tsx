"use client";

import { useFeatureReveal } from "../hooks/useFeatureReveal";
import { features } from "../entities/features";
import { FeatureCard } from "./feature-card";
import styles from "./landing.module.css";

export function FeatureGrid() {
  const grid = useFeatureReveal();

  return (
    <section ref={grid} aria-label="Support features" className={styles.benefits}>
      {features.map((feature) => (
        <FeatureCard key={feature.scene} {...feature} />
      ))}
    </section>
  );
}
