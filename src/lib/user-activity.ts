/**
 * Background polling stops while nobody is using the page, so an open tab left on a desk
 * does not keep sending requests all night. Polling resumes on the next interaction.
 *
 * `NEXT_PUBLIC_IDLE_POLL_PAUSE_MINUTES` sets the idle window (default 5). `0` disables the
 * pause, for screens that are meant to stay live without anyone touching them.
 */
const configuredMinutes = Number(process.env.NEXT_PUBLIC_IDLE_POLL_PAUSE_MINUTES ?? "5");
const IDLE_AFTER_MS =
  Number.isFinite(configuredMinutes) && configuredMinutes >= 0 ? configuredMinutes * 60_000 : 300_000;

const ACTIVITY_EVENTS = ["pointerdown", "pointermove", "keydown", "wheel", "touchstart"] as const;

let lastActivityAt = Date.now();
let listening = false;

function markActive(): void {
  lastActivityAt = Date.now();
}

function ensureListening(): void {
  if (listening || typeof window === "undefined") return;
  listening = true;
  for (const event of ACTIVITY_EVENTS) {
    window.addEventListener(event, markActive, { capture: true, passive: true });
  }
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) markActive();
  });
}

/** Pure check, exported for tests. */
export function isIdle(lastActivity: number, now: number, idleAfterMs: number): boolean {
  if (idleAfterMs <= 0) return false;
  return now - lastActivity >= idleAfterMs;
}

/** True when a background poll should run now: the tab is visible and someone used it recently. */
export function shouldPollNow(): boolean {
  if (typeof document === "undefined") return false;
  ensureListening();
  if (document.hidden) return false;
  return !isIdle(lastActivityAt, Date.now(), IDLE_AFTER_MS);
}
