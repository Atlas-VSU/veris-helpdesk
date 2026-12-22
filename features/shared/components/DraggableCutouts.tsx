"use client";

import { useCallback, useEffect, useRef, type CSSProperties, type PointerEvent } from "react";
import { cutoutPaths } from "./cutoutPaths";
import { createReleaseBurst } from "../utils/releaseBurst";
import { releaseOnEscape } from "../utils/releaseOnEscape";
import styles from "./LandingArtwork.module.css";

// Each cutout uses the same 100-unit artboard.
const shapes = {
  ...cutoutPaths,
  check: "M8 51Q-2 39 10 30Q19 24 30 34L44 50L76 8Q86-2 96 8Q105 17 95 31L55 89Q44 103 32 85Z",
  person: "M50 46A22 22 0 1 1 51 46Q92 47 96 83Q98 95 84 95H15Q1 95 4 82Q8 48 50 46Z",
  chat: "M5 29Q4 9 28 9H74Q96 9 96 32V85Q94 99 82 88L66 73H27Q5 73 5 51Z",
  arrow:
    "M12 61Q0 58 6 45Q9 39 23 39L61 40L40 17Q34 9 42 4Q49 0 59 7L95 40Q105 50 94 61L56 94Q44 103 38 93Q34 87 42 78L61 60Z",
  steps:
    "M3 73Q2 53 23 52L34 53V43Q35 22 56 30L66 35V21Q67 2 83 4Q98 5 97 24V77Q97 99 77 96Q65 95 63 84Q44 108 32 84Q7 102 3 73Z",
};

type Cutout = [keyof typeof shapes, string, number, number, number, number];
// Shape, ink, horizontal and vertical center, width in percent, rotation.
const left: Cutout[] = [
  ["flower", "gold", 19, 13, 25, 12],
  ["steps", "red", 49, 24, 24, -14],
  ["person", "green", 12, 42, 25, -27],
  ["flower", "sage", 82, 34, 24, 13],
  ["heart", "gold", 49, 54, 24, -15],
  ["seal", "blue", 81, 62, 23, 12],
  ["oval", "sky", 17, 67, 31, -23],
  ["ticket", "red", 19, 89, 29, -12],
  ["seal", "clay", 55, 85, 24, 18],
  ["star", "green", 3, 80, 15, 18],
];
const right: Cutout[] = [
  ["arrow", "gold", 17, 33, 28, 32],
  ["person", "red", 45, 16, 21, -13],
  ["ticket", "gold", 79, 15, 23, 17],
  ["seal", "clay", 42, 43, 22, 6],
  ["oval", "sky", 73, 40, 25, -35],
  ["flower", "green", 17, 64, 25, 9],
  ["chat", "sage", 75, 64, 31, -11],
  ["person", "blue", 43, 81, 22, 14],
  ["star", "red", 77, 86, 22, -8],
  ["check", "green", 98, 33, 18, 10],
];

type Pull = {
  button: HTMLButtonElement;
  id: number;
  startX: number;
  startY: number;
  baseX: number;
  baseY: number;
  x: number;
  y: number;
  inverse: DOMMatrix;
};

function paper(button: HTMLButtonElement) {
  return button.querySelector<HTMLElement>("[data-paper]")!;
}

function pullTransform(x: number, y: number, lift: number, stretch = 0) {
  const distance = Math.hypot(x, y);
  const direction = Math.atan2(y, x) * 180 / Math.PI;
  const lean = (x / Math.max(distance, 1)) * Math.min(8, distance * 8 / 52);
  return `translate(${x}px, ${y}px) rotate(${lean}deg) scale(${lift}) rotate(${direction}deg) scaleX(${1 + stretch}) rotate(${-direction}deg)`;
}

const compactLeft: Cutout[] = [["flower", "sage", 50, 50, 54, -15]];
const compactRight: Cutout[] = [["ticket", "gold", 50, 50, 56, 15]];

export function DraggableCutouts({ side, compact = false }: { side: "left" | "right"; compact?: boolean }) {
  const cutouts = compact
    ? (side === "left" ? compactLeft : compactRight)
    : (side === "left" ? left : right);
  const drag = useRef<Pull | null>(null);
  const dragged = useRef(false);
  const animations = useRef(new Map<HTMLButtonElement, Animation[]>());

  function clearAnimations(button: HTMLButtonElement) {
    animations.current.get(button)?.forEach((animation) => animation.cancel());
    animations.current.delete(button);
    delete button.dataset.settling;
  }

  function move(e: PointerEvent<HTMLButtonElement>) {
    const start = drag.current;
    if (!start || start.id !== e.pointerId) return;
    const dx = e.clientX - start.startX;
    const dy = e.clientY - start.startY;
    if (Math.hypot(dx, dy) >= 4) dragged.current = true;
    if (!dragged.current) return;
    const local = start.inverse.transformPoint({ x: dx, y: dy });
    const x = start.baseX + local.x;
    const y = start.baseY + local.y;
    const distance = Math.hypot(x, y);
    const limit = compact ? 30 : 52;
    const ratio = limit / Math.max(limit, distance);
    start.x = x * ratio;
    start.y = y * ratio;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    paper(start.button).style.transform = reduced
      ? `translate(${start.x}px, ${start.y}px)`
      : pullTransform(start.x, start.y, 1.06, Math.min(distance / 52, 1) * .05);
  }

  const release = useCallback((button: HTMLButtonElement, cancelled: boolean) => {
    const start = drag.current;
    if (!start || start.button !== button) return;
    drag.current = null;
    if (cancelled) dragged.current = true;
    const element = paper(button);
    const currentTransform = getComputedStyle(element).transform;
    delete button.dataset.held;
    element.style.transform = "";

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const distance = Math.hypot(start.x, start.y);
    const rebound = dragged.current && !cancelled && distance >= 4;
    const back = Math.min(distance / 52, 1);
    const ux = start.x / Math.max(distance, 1);
    const uy = start.y / Math.max(distance, 1);
    const frames = rebound ? [
      { transform: currentTransform, offset: 0, easing: "cubic-bezier(.2,.8,.3,1)" },
      { transform: pullTransform(0, 0, 1, -.04 * back), offset: .29 },
      { transform: pullTransform(-ux * 10 * back, -uy * 10 * back, 1), offset: .43 },
      { transform: pullTransform(ux * 3 * back, uy * 3 * back, 1), offset: .72 },
      { transform: "none", offset: 1 },
    ] : [
      { transform: currentTransform },
      { transform: "none" },
    ];
    button.dataset.settling = "";
    const animation = element.animate(frames, {
      duration: rebound ? 490 : 160,
      easing: rebound ? "linear" : "ease-out",
    });

    const running = [animation];
    const burstThreshold = compact ? 14 : 24;
    if (rebound && distance > burstThreshold) {
      const direction = Math.atan2(-uy, -ux);
      running.push(...createReleaseBurst(button, direction, button.offsetWidth));
    }
    animations.current.set(button, running);
    animation.onfinish = () => {
      if (animations.current.get(button)?.[0] !== animation) return;
      animations.current.delete(button);
      delete button.dataset.settling;
    };
  }, [compact]);

  useEffect(() => {
    const running = animations.current;
    const onEscape = (event: KeyboardEvent) => {
      const active = drag.current;
      if (event.key !== "Escape" || !active) return;
      release(active.button, true);
      releaseOnEscape(active.button, active.id);
    };
    window.addEventListener("keydown", onEscape);
    return () => {
      window.removeEventListener("keydown", onEscape);
      running.forEach((group) => {
        group.forEach((animation) => animation.cancel());
      });
      running.clear();
    };
  }, [release]);

  return (
    <div className={styles[side] + (compact ? " " + styles.compact : "")}>
      {cutouts.map(([shape, ink, x, y, size, angle], i) => (
        <button
          key={i}
          type="button"
          tabIndex={i === 0 ? 0 : -1}
          aria-label={`Turn the ${ink} ${shape}`}
          style={
            {
              "--i": i,
              left: x + "%",
              top: y + "%",
              width: size + "%",
              color: `var(--${ink})`,
              rotate: angle + "deg",
            } as CSSProperties
          }
          onPointerDown={(e) => {
            if (!e.isPrimary || e.button !== 0 || drag.current) return;
            const button = e.currentTarget;
            const element = paper(button);
            const previous = new DOMMatrix(getComputedStyle(element).transform);
            clearAnimations(button);
            button.dataset.held = "";
            const rest = new DOMMatrix(getComputedStyle(button).transform);
            const inverse = new DOMMatrix()
              .rotate(angle)
              .multiply(new DOMMatrix([rest.a, rest.b, rest.c, rest.d, 0, 0]))
              .inverse();
            const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
            element.style.transform = pullTransform(previous.e, previous.f, reduced ? 1 : 1.06);
            dragged.current = false;
            drag.current = {
              button, id: e.pointerId, startX: e.clientX, startY: e.clientY,
              baseX: previous.e, baseY: previous.f, x: previous.e, y: previous.f, inverse,
            };
            button.setPointerCapture(e.pointerId);
          }}
          onPointerMove={move}
          onPointerUp={(e) => {
            if (drag.current?.id === e.pointerId) release(e.currentTarget, false);
          }}
          onPointerCancel={(e) => {
            if (drag.current?.id === e.pointerId) release(e.currentTarget, true);
          }}
          onLostPointerCapture={(e) => {
            if (drag.current?.id === e.pointerId) release(e.currentTarget, true);
          }}
          onClick={(e) => {
            // Pointer capture can dispatch a click after a drag. Keyboard clicks have zero detail.
            if (e.detail && dragged.current) return;
            e.currentTarget.classList.toggle(styles.turned);
          }}
          onKeyDown={(e) => {
            if (!e.key.startsWith("Arrow")) return;
            e.preventDefault();
            const buttons = Array.from(e.currentTarget.parentElement!.querySelectorAll("button")).filter(
              (b) => b.offsetWidth,
            );
            const step = ["ArrowDown", "ArrowRight"].includes(e.key) ? 1 : -1;
            buttons[(i + step + buttons.length) % buttons.length].focus();
          }}
        >
          <span data-paper="" className={styles.paper}>
            <svg viewBox="0 0 100 100" aria-hidden="true">
              <path fill="currentColor" fillRule="evenodd" d={shapes[shape]} />
            </svg>
          </span>
        </button>
      ))}
    </div>
  );
}
