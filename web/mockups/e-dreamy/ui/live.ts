// Scroll-driven UI flags live outside React state: the countdown's beat near the screen and the gallery's first
// mount. A change re-renders only the one component that reads it (QA, 12 Dec: kept in App's state, each change
// re-rendered every chapter of the story, 40-58 ms tasks on a 4x-slowed CPU, right at the chapter boundaries).
import { useSyncExternalStore } from 'react'

type Key = 'countdownOn' | 'galleryMounted'

const state: Record<Key, boolean> = { countdownOn: false, galleryMounted: false }
const subs = new Set<() => void>()

export function setLive(k: Key, v: boolean) {
  if (state[k] === v) return
  state[k] = v
  subs.forEach((f) => f())
}

function subscribe(f: () => void) {
  subs.add(f)
  return () => {
    subs.delete(f)
  }
}

export function useLive(k: Key): boolean {
  return useSyncExternalStore(
    subscribe,
    () => state[k],
    () => state[k],
  )
}
