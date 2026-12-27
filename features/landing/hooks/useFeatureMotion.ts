import { useCallback, useEffect, useRef } from "react";
import { createReleaseBurst } from "@/features/shared";
import { motions } from "../entities/scenes";
import type { FeatureCardProps } from "../entities/types";

export function useFeatureMotion(scene: FeatureCardProps["scene"]) {
  const art = useRef<HTMLDivElement>(null);
  const base = useRef<SVGSVGElement>(null);
  const detail = useRef<SVGSVGElement>(null);
  const animations = useRef<Animation[]>([]);
  const feedbackTimer = useRef<number | undefined>(undefined);

  const clear = useCallback(() => {
    animations.current.forEach((animation) => animation.cancel());
    animations.current = [];
    window.clearTimeout(feedbackTimer.current);
    if (art.current) {
      delete art.current.dataset.active;
    }
  }, []);

  useEffect(() => clear, [clear]);

  function play() {
    const host = art.current;
    const first = base.current;
    const second = detail.current;
    if (!host || !first || !second) return;
    clear();
    host.dataset.active = "";
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      feedbackTimer.current = window.setTimeout(clear, 350);
      return;
    }

    const motion = motions[scene];
    const options = { duration: 680, easing: "ease-in-out" };
    const primary = first.animate(motion.base, options);
    const secondary = second.animate(motion.detail, options);
    const running = [primary, secondary];

    if (scene === "track") {
      const hands = first.querySelector("path");
      if (hands) {
        running.push(hands.animate([
          { transform: "rotate(0deg)" },
          { transform: "rotate(360deg)" },
        ], { duration: 480, easing: "steps(4, end)" }));
      }
      const check = second.querySelector<SVGPathElement>("path:last-child");
      if (check) {
        const length = String(check.getTotalLength());
        running.push(check.animate([
          { strokeDasharray: length, strokeDashoffset: length },
          { strokeDasharray: length, strokeDashoffset: length, offset: .35 },
          { strokeDasharray: length, strokeDashoffset: "0", offset: .64 },
          { strokeDasharray: length, strokeDashoffset: "0" },
        ], options));
      }
    }
    running.push(...createReleaseBurst(host, motion.direction, first.clientWidth));
    animations.current = running;
    primary.onfinish = () => {
      if (animations.current[0] === primary) clear();
    };
  }

  return { art, base, detail, play };
}
