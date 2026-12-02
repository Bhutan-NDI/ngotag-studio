/**
 * A typeface that covers Dzongkha (Tibetan script), for screens whose copy
 * will be translated. None of Studio's other fonts has Tibetan glyphs, so the
 * stacks below put it after them: Latin text keeps the theme's font, and
 * Dzongkha falls through to this one. Each theme font has a fallback, because
 * an unset custom property would void the whole stack. Not preloaded, so it is
 * only fetched where a screen uses it.
 */
import { Noto_Serif_Tibetan } from 'next/font/google'

const notoSerifTibetan = Noto_Serif_Tibetan({
  subsets: ['tibetan'],
  variable: '--font-dzongkha',
  display: 'swap',
  preload: false,
})

/** Put on the screen's root element so the stacks below resolve. */
export const dzongkhaFontVariable = notoSerifTibetan.variable

/** Body text: the theme's body font, then Dzongkha. */
export const dzongkhaBodyStack =
  '[font-family:var(--font-bhutanndi-body,var(--font-sans,ui-sans-serif)),var(--font-dzongkha,serif),sans-serif]'

/** Headings: the theme's display font, then Dzongkha. */
export const dzongkhaDisplayStack =
  '[font-family:var(--font-bhutanndi-display,var(--font-sans,ui-sans-serif)),var(--font-dzongkha,serif),sans-serif]'
