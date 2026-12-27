import { useEffect, useState } from "react";

export function useIsPortrait(): boolean {
  const getIsPortrait = () => {
    if (typeof window === "undefined") return false;
    if (window.matchMedia) {
      return window.matchMedia("(orientation: portrait)").matches;
    }
    return window.innerHeight > window.innerWidth;
  };

  const [isPortrait, setIsPortrait] = useState<boolean>(getIsPortrait);

  useEffect(() => {
    const mq = window.matchMedia?.("(orientation: portrait)");
    const update = () => setIsPortrait(getIsPortrait());
    mq?.addEventListener?.("change", update);
    window.addEventListener("resize", update);
    window.addEventListener("orientationchange", update);
    return () => {
      mq?.removeEventListener?.("change", update);
      window.removeEventListener("resize", update);
      window.removeEventListener("orientationchange", update);
    };
  }, []);

  return isPortrait;
}
