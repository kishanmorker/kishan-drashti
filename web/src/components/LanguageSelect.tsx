import {
  Select,
  SelectContent,
  SelectItem,
  SelectLabel,
  SelectList,
  SelectTrigger,
  SelectValue,
} from '@ui-sdk/react/select'
import type { CSSProperties } from 'react'
import { GlassPopupAnchor, GlassPopupSurface, useGlassPopup } from '@/components/liquid-glass/glass-popup'

export type LangCode = 'gu' | 'en' | 'hi'

export type LanguageOption = {
  value: LangCode
  label: string
}

const LANGUAGES: LanguageOption[] = [
  { value: 'gu', label: 'ગુજરાતી' },
  { value: 'en', label: 'English' },
  { value: 'hi', label: 'हिन्दी' },
]

export function LanguageSelect({
  value,
  onValueChange,
}: {
  value: LangCode
  onValueChange: (lang: LangCode) => void
}) {
  const popup = useGlassPopup({ matchWidth: true, tempo: 'quick' })

  return (
    <Select
      value={value}
      onValueChange={(next: unknown) => {
        if (next === 'gu' || next === 'en' || next === 'hi') onValueChange(next)
      }}
    >
      <div className="flex flex-col">
        <SelectLabel className="sr-only">Language</SelectLabel>
        <SelectTrigger
          data-glass-host=""
          aria-label="Select language"
          className="flex h-10 min-w-[126px] cursor-pointer items-center justify-between gap-2 rounded-full border border-white/30 bg-white/15 px-3.5 text-[13px] font-semibold text-[#FFF9F0] shadow-sm backdrop-blur-md outline-none select-none focus-visible:ring-2 focus-visible:ring-[#FFF4DC]/60 data-[glass-tone=dark]:text-[#FFF9F0] data-[glass-tone=light]:text-[#4A0D18]"
        >
          <GlassPopupAnchor popup={popup} />
          <span className="inline-flex items-center gap-1.5">
            <svg
              aria-hidden
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.9"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="size-[15px] shrink-0 opacity-85"
            >
              <circle cx="12" cy="12" r="9" />
              <path d="M3.6 9h16.8M3.6 15h16.8M12 3a13.5 13.5 0 0 0 0 18M12 3a13.5 13.5 0 0 1 0 18" />
            </svg>
            <SelectValue />
          </span>
          <svg
            aria-hidden
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="size-3.5 shrink-0 opacity-65"
          >
            <path d="m6 9 6 6 6-6" />
          </svg>
        </SelectTrigger>
      </div>

      <SelectContent
        data-glass-popup=""
        data-glass-skip=""
        sideOffset={10}
        className="z-50 rounded-3xl p-1.5 text-[13.5px] text-[#541420] outline-none data-[glass-tone=dark]:text-white data-[glass-tone=light]:text-[#541420]"
      >
        <GlassPopupSurface popup={popup} />
        <SelectList className="max-h-60 overflow-y-auto rounded-[18px] outline-none">
          {LANGUAGES.map((opt, i) => (
            <SelectItem
              key={opt.value}
              value={opt.value}
              style={{ '--glass-i': i } as CSSProperties}
              className="relative flex h-9 cursor-pointer items-center justify-between rounded-2xl px-3 font-medium outline-none select-none data-[highlighted]:bg-[#541420]/10 data-[selected]:font-semibold"
            >
              <span>{opt.label}</span>
              {value === opt.value && (
                <svg
                  aria-hidden
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="size-3.5 opacity-80"
                >
                  <path d="M20 6 9 17l-5-5" />
                </svg>
              )}
            </SelectItem>
          ))}
        </SelectList>
      </SelectContent>
    </Select>
  )
}
