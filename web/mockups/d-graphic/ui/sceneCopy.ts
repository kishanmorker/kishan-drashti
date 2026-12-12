// Stage 3 strings (proposed, like copy.ts): the scroll models' hints and controls, and the palette menu.
import type { Lang } from '../copy'

export interface SceneUi {
  /** First scene, free / rest / swipe. */
  swipeHint: string
  /** First scene, story mode. */
  tapHint: string
  next: string
  play: string
  pause: string
  /** The scene list (the jump pill in the scroll models). */
  scenes: string
  colours: string
  coloursTitle: string
  /** Story mode on phones under 400 px: the map and calendar chips' short visible labels (their aria-labels keep the
   *  full action), so the play / pause and next pair has its corner beside them. */
  mapShort: string
  calShort: string
}

export const SCENE_UI: Record<Lang, SceneUi> = {
  gu: {
    swipeHint: 'ઉપર સરકાવો',
    tapHint: 'આગળ જોવા ટૅપ કરો',
    next: 'આગળનું પાનું',
    play: 'આપમેળે આગળ ચલાવો',
    pause: 'થોભાવો',
    scenes: 'પાનું પસંદ કરો',
    colours: 'રંગ',
    coloursTitle: 'રંગ પસંદ કરો',
    mapShort: 'સ્થળ',
    calShort: 'કેલેન્ડર',
  },
  en: {
    swipeHint: 'Swipe up',
    tapHint: 'Tap to continue',
    next: 'Next page',
    play: 'Play',
    pause: 'Pause',
    scenes: 'Go to a page',
    colours: 'Colours',
    coloursTitle: 'Choose colours',
    mapShort: 'Venue',
    calShort: 'Calendar',
  },
  hi: {
    swipeHint: 'ऊपर सरकाएँ',
    tapHint: 'आगे देखने के लिए टैप करें',
    next: 'अगला पन्ना',
    play: 'अपने आप आगे चलाएँ',
    pause: 'रोकें',
    scenes: 'पन्ना चुनें',
    colours: 'रंग',
    coloursTitle: 'रंग चुनें',
    mapShort: 'स्थान',
    calShort: 'कैलेंडर',
  },
}
