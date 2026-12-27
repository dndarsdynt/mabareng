import { useEffect } from "react";

// Aman untuk iOS lama & HTTP lokal: gagal diam-diam tanpa error.
export function useWakeLock(active: boolean): void {
  useEffect(() => {
    if (!active || !("wakeLock" in navigator)) return;

    let sentinel: WakeLockSentinel | null = null;
    let cancelled = false;

    const requestLock = async () => {
      try {
        if (document.visibilityState !== "visible") return;
        const lock = await navigator.wakeLock.request("screen");
        if (cancelled) {
          await lock.release();
        } else {
          sentinel = lock;
        }
      } catch {
        // Browser menolak / tidak mendukung Wake Lock (misal HTTP non-localhost).
      }
    };

    void requestLock();
    document.addEventListener("visibilitychange", requestLock);

    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", requestLock);
      if (sentinel) {
        void sentinel.release().catch(() => {});
      }
    };
  }, [active]);
}
