import { cutoutPaths } from "../components/cutoutPaths";
import styles from "../components/Artwork.module.css";

const accents = [
  ["star", "gold"],
  ["flower", "sage"],
  ["heart", "red"],
] as const;

export function createReleaseBurst(host: HTMLElement, direction: number, size: number) {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return [];
  return accents.map(([cutout, color], i) => {
    const particle = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    particle.setAttribute("viewBox", "0 0 100 100");
    particle.setAttribute("aria-hidden", "true");
    particle.setAttribute("data-spark", "");
    particle.setAttribute("class", styles.spark);
    path.setAttribute("fill", `var(--${color})`);
    path.setAttribute("fill-rule", "evenodd");
    path.setAttribute("d", cutoutPaths[cutout]);
    particle.append(path);
    host.append(particle);

    const angle = direction + (i - 1) * .8;
    const edge = size * .45;
    const spread = Math.min(60, Math.max(45, size * .65));
    const fromX = Math.cos(angle) * edge;
    const fromY = Math.sin(angle) * edge;
    const toX = fromX + Math.cos(angle) * spread;
    const toY = fromY + Math.sin(angle) * spread;
    const peakX = fromX + (toX - fromX) * .55;
    const peakY = fromY + (toY - fromY) * .55;
    const burst = particle.animate([
      { transform: `translate(${fromX}px,${fromY}px) scale(.7)`, opacity: 0 },
      { transform: `translate(${peakX}px,${peakY}px) rotate(${(i - 1) * 18}deg) scale(1)`, opacity: 1, offset: .32 },
      { transform: `translate(${toX}px,${toY}px) rotate(${(i - 1) * 45}deg) scale(.82)`, opacity: 0 },
    ], { delay: 142, duration: 340, easing: "ease-out" });
    const remove = () => particle.remove();
    burst.onfinish = remove;
    burst.oncancel = remove;
    return burst;
  });
}
