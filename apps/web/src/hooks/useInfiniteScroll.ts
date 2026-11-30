"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Returns a ref for a sentinel element; `onReachEnd` fires when it scrolls
 * near the viewport. `version` (e.g. the item count) re-arms the observer
 * after each page so a short page keeps loading.
 */
export function useInfiniteScroll(onReachEnd: () => void, enabled: boolean, version: number) {
  const [node, setNode] = useState<HTMLElement | null>(null);
  const callback = useRef(onReachEnd);
  useEffect(() => {
    callback.current = onReachEnd;
  });

  useEffect(() => {
    if (!node || !enabled) return;
    const observer = new IntersectionObserver((entries) => entries.some((e) => e.isIntersecting) && callback.current(), {
      rootMargin: "600px 0px",
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, [node, enabled, version]);

  return setNode;
}
