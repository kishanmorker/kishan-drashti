// One 12 ms tick on Android, only after the guest has tapped the page (Chrome blocks vibration before that).
export function buzz() {
  try {
    const ua = (navigator as Navigator & { userActivation?: { hasBeenActive: boolean } }).userActivation
    if (ua && !ua.hasBeenActive) return
    navigator.vibrate?.(12)
  } catch {
    /* optional */
  }
}
