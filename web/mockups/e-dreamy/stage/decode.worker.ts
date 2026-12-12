// Decodes and resizes a figure off the main thread. createImageBitmap applies its resize (and premultiply) on the
// thread that calls it: on the page that was a 42-46 ms main-thread task per figure on a 4x-slowed CPU, in the middle
// of the scroll (QA trace, 12 Dec: image_bitmap_factories DecodeImageOnDecoderThread). Here it costs the page nothing;
// the bitmap is transferred back.
type Job = { id: number; url: string; height: number; low: boolean }
type Scope = { onmessage: ((e: MessageEvent<Job>) => void) | null; postMessage: (m: unknown, t?: Transferable[]) => void }
const scope = self as unknown as Scope

scope.onmessage = async (e) => {
  const { id, url, height, low } = e.data
  try {
    const r = await fetch(url, { priority: low ? 'low' : 'auto' } as RequestInit)
    if (!r.ok) throw new Error(`${r.status}`)
    const blob = await r.blob()
    const bmp = await createImageBitmap(blob, {
      premultiplyAlpha: 'premultiply',
      colorSpaceConversion: 'none',
      resizeHeight: height,
      resizeQuality: 'high',
    })
    scope.postMessage({ id, bmp }, [bmp])
  } catch (err) {
    scope.postMessage({ id, error: String(err) })
  }
}
