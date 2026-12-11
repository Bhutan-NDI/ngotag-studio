import {
  DM_Sans,
  JetBrains_Mono,
  Noto_Serif_Tibetan,
  Sora,
} from 'next/font/google'

const dmSans = DM_Sans({
  subsets: ['latin'],
  variable: '--font-sans',
  display: 'swap',
})

const sora = Sora({
  subsets: ['latin'],
  variable: '--font-serif',
  display: 'swap',
})

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-mono',
  display: 'swap',
})

/**
 * Dzongkha fallback (UX-EW-01 §2.4): the first release is English only, but
 * the typeface must already cover Dzongkha so adding it later isn't a visual
 * redesign. None of the Latin fonts has Tibetan-script glyphs, so this is
 * appended to every font stack (globals.css). Only the `tibetan` subset is
 * loaded, and its unicode-range means it is downloaded only when Dzongkha
 * text is actually on the page. Typeface choice to be confirmed with UX.
 */
const dzongkha = Noto_Serif_Tibetan({
  subsets: ['tibetan'],
  variable: '--font-dzongkha',
  display: 'swap',
  preload: false,
})

export const fontVariables = `${dmSans.variable} ${sora.variable} ${jetbrainsMono.variable} ${dzongkha.variable}`
