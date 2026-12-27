/** `refused`: the browser has no screen lock or will not give it (battery saver, permissions). */
export type LockStatus = "off" | "held" | "refused";

/**
 * Keeps the screen on until the returned function is called. Browsers drop the lock whenever
 * the page is hidden, so it is requested again each time the page comes back.
 * @param onchange - Told whenever the lock is gained, refused or let go.
 */
export function keepScreenOn(onchange: (status: LockStatus) => void) {
  let lock: WakeLockSentinel | undefined;
  let stopped = false;

  const request = async () => {
    if (document.visibilityState !== "visible" || (lock && !lock.released)) return;
    try {
      const granted = await navigator.wakeLock.request("screen");
      if (stopped || (lock && !lock.released)) return void granted.release();
      lock = granted;
      onchange("held");
      granted.addEventListener("release", () => {
        if (!stopped && lock === granted) onchange("off");
      });
    } catch {
      if (!stopped) onchange("refused");
    }
  };

  void request();
  document.addEventListener("visibilitychange", request);
  return () => {
    stopped = true;
    document.removeEventListener("visibilitychange", request);
    void lock?.release();
    onchange("off");
  };
}
