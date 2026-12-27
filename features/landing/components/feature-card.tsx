"use client";

import { scenes } from "../entities/scenes";
import type { FeatureCardProps } from "../entities/types";
import { useFeatureMotion } from "../hooks/useFeatureMotion";
import styles from "./landing.module.css";

export function FeatureCard({ title, description, scene }: FeatureCardProps) {
  const [Base, Detail] = scenes[scene];
  const { art, base, detail, play } = useFeatureMotion(scene);

  return (
    <article data-reveal className={styles.benefit}>
      <div ref={art} className={styles.art} data-scene={scene} aria-hidden="true">
        <div>
          <Base ref={base} size={88} strokeWidth={1.25} />
          <Detail ref={detail} size={64} strokeWidth={1.5} />
        </div>
      </div>
      <div>
        <h2 className="mb-3 text-[1.5rem] font-serif font-bold">
          <button type="button" className={styles.benefitTitle} onClick={play} aria-label={`Animate ${title}`}>
            {title}
          </button>
        </h2>
        <p className="leading-relaxed">{description}</p>
      </div>
    </article>
  );
}
