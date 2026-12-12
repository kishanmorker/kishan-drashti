// The open tap's preparations (phone QA, 12 Dec): the story is rendered hidden behind the welcome (App), the audio
// device is woken at load (main.tsx) and the couple picture's canvas decode is done on the welcome (Welcome). The dev
// switch ?prep=0 turns all three off, so the reveal can be timed both ways (tools/mockups/perf.py --url ...?prep=0).
export const NO_PREP = (() => {
  try {
    return new URLSearchParams(location.search).get('prep') === '0'
  } catch {
    return false
  }
})()
