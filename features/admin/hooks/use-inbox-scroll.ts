import { useLayoutEffect, useRef } from "react";
import type { AdminNotification } from "@/types/database";

export function useInboxScroll(notifications?: AdminNotification[]) {
  const listRef = useRef<HTMLUListElement>(null);

  useLayoutEffect(() => {
    const list = listRef.current;
    if (!list || !notifications?.length) return;

    // Snapping aligns one edge. Hide any fragment at the other edge, except for oversized cards.
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        const fits = entry.boundingClientRect.height <= list.clientHeight;
        const clipped = fits && entry.isIntersecting && entry.intersectionRatio < 0.995;
        entry.target.toggleAttribute("data-clipped", clipped);
      }
    }, { root: list, threshold: [0, 0.995] });

    for (const row of list.children) observer.observe(row);
    return () => observer.disconnect();
  }, [notifications]);

  return listRef;
}
