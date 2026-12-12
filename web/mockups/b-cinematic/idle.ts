// Main-thread budget for the stage's heavy one-off steps (a cast upload, a normal map, a title layout, a title raster,
// a night plate). Each step waits for its own slice, so no task ever carries two of them: on the phone they used to
// pile into single 70-660 ms tasks at the open and during the burns. Prefetch work takes idle periods, one step per
// period, in order; work the next frame needs now ("urgent") takes the next macrotask, never the current one.
type Deadline = { timeRemaining(): number; didTimeout: boolean }
type RIC = (cb: (d: Deadline) => void, o?: { timeout: number }) => number
const ric: RIC | undefined = (window as unknown as { requestIdleCallback?: RIC }).requestIdleCallback?.bind(window)

// a MessageChannel post is a fresh task without setTimeout's clamping
const mc = typeof MessageChannel !== 'undefined' ? new MessageChannel() : null
const waiting: (() => void)[] = []
if (mc)
  mc.port1.onmessage = () => {
    const f = waiting.shift()
    f?.()
  }
const nextTask = () =>
  new Promise<void>((res) => {
    if (!mc) return void setTimeout(res, 0)
    waiting.push(res)
    mc.port2.postMessage(0)
  })

let chain: Promise<void> = Promise.resolve()

/** Resolves at the start of a task of its own: urgent -> the next macrotask; otherwise the next idle period, after
 *  every idle slice asked for earlier has had its own. */
export function slice(urgent = false): Promise<void> {
  if (urgent || !ric) return nextTask()
  const next = chain.then(() => new Promise<void>((res) => void ric(() => res(), { timeout: 400 })))
  chain = next
  return next
}
