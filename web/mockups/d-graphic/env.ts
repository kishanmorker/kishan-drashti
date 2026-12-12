// Shared page environment: viewport, language and mode, passed down through one context.
import { createContext, useContext } from 'react'
import type { InvitationCopy } from '@/data/invitationData'
import type { Lang, Ui } from './copy'
import type { Fam } from './type/fit'
import type { PaletteId } from './palette'
import type { SceneMode } from '../_shared/scenes'

export interface Env {
  W: number
  H: number
  lang: Lang
  fam: Fam
  t: InvitationCopy
  ui: Ui
  /** 'story': the pinned scroll story; 'plain': the plain document (reduced motion, ?plain=1). */
  mode: 'story' | 'plain'
  muted: boolean
  fonts: number
  small: boolean
  sticker: boolean
  guest: string
  /** The colour palette (live switch, stage 3). */
  palette: PaletteId
  /** The scroll model (?mode=free|rest|swipe|story; the plain document is always free). */
  scenes: SceneMode
}

export const EnvCtx = createContext<Env | null>(null)
export function useEnv(): Env {
  const e = useContext(EnvCtx)
  if (!e) throw new Error('EnvCtx missing')
  return e
}

export const params = new URLSearchParams(typeof location !== 'undefined' ? location.search : '')

/** The guest's name from ?to=, sanitised as web/src/App.tsx does it today. */
export function guestName(): string {
  const raw = params.get('to')
  if (!raw) return ''
  // eslint-disable-next-line no-control-regex
  return raw.replace(/[\u0000-\u001F\u007F<>{}[\]\\`|^]/g, '').replace(/\s+/g, ' ').trim().slice(0, 40)
}
