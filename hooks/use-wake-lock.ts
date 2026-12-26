import { useEffect } from "react";

/** A phone that locks itself stops the microphone, so the screen stays on while recording. */
export function useWakeLock(isActive: boolean): void {
  useEffect(() => {
    if (!isActive || !("wakeLock" in navigator)) return;
    let lock: WakeLockSentinel | null = null;
    let isOver = false;

    async function acquire() {
      if (document.visibilityState !== "visible") return;
      try {
        const acquired = await navigator.wakeLock.request("screen");
        if (isOver) void acquired.release();
        else lock = acquired;
      } catch {
        // Refused on low battery, for example. Recording still works while the screen is on.
      }
    }

    // The browser drops the lock whenever the doctor switches to another app.
    const reacquire = () => void acquire();
    void acquire();
    document.addEventListener("visibilitychange", reacquire);
    return () => {
      isOver = true;
      document.removeEventListener("visibilitychange", reacquire);
      void lock?.release();
    };
  }, [isActive]);
}
