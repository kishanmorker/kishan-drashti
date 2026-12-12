// Image loading helpers shared by the welcome and the film (kept out of the component modules so Fast Refresh can swap
// those in place): the decoded hero couple, and the owner's optional art slots listed in manifest.json.
import { asset, COUPLE } from '../_shared/kit'

let heroImg: Promise<HTMLImageElement> | null = null
export function loadHero(): Promise<HTMLImageElement> {
  if (!heroImg)
    heroImg = new Promise((res, rej) => {
      const img = new Image()
      img.decoding = 'async'
      img.onload = () => (img.decode ? img.decode().catch(() => {}).then(() => res(img)) : res(img))
      img.onerror = rej
      img.src = COUPLE.hero
    })
  return heroImg
}

/** Owner art slots that exist only when the file is listed in manifest.json (none yet). */
let slots: Promise<Set<string>> | null = null
export function ownerSlots(): Promise<Set<string>> {
  if (!slots)
    slots = fetch(asset('manifest.json'))
      .then((r) => (r.ok ? r.json() : []))
      .then((list: { url: string }[]) => new Set(list.map((x) => x.url.split('/').pop() ?? '')))
      .catch(() => new Set<string>())
  return slots
}

