import { useEffect, useState } from "react";

const COMPACT_MEDIA_QUERY =
  "(max-width: 767px), (orientation: portrait) and (max-width: 1024px)";

function getInitialCompactState(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return false;
  }
  return window.matchMedia(COMPACT_MEDIA_QUERY).matches;
}

export function useIsCompactViewport(): boolean {
  const [isCompact, setIsCompact] = useState<boolean>(getInitialCompactState);

  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
      return;
    }
    const mq = window.matchMedia(COMPACT_MEDIA_QUERY);
    const handleChange = (event: MediaQueryListEvent) => {
      setIsCompact(event.matches);
    };
    setIsCompact(mq.matches);
    mq.addEventListener("change", handleChange);
    return () => {
      mq.removeEventListener("change", handleChange);
    };
  }, []);

  return isCompact;
}
