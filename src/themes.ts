/**
 * Theme catalog.
 *
 * Common Ground uses one intentional product theme. The token source is
 * `src/themes.css`; this catalog keeps the active identity typed and easy to
 * extend later:
 *   1. Add a `[data-theme="my-id"] { ... }` block in src/themes.css with
 *      the shadcn token overrides (include `color-scheme: light;` for
 *      light themes).
 *   2. Add an entry here for type safety, autocomplete, and UI display.
 *   3. Add the theme's background to the first-paint <style> block in
 *      index.html so the pre-CSS frame matches (no white flash).
 *   4. Switch via `data-theme` on <html> in index.html.
 *
 * Color values live in styles.css / themes.css - this file is metadata only.
 */

export const THEMES = [
  {
    id: 'obsidian',
    label: 'Obsidian Concierge',
    description: 'Warm dark surfaces with champagne, emerald, and indigo signals.',
  },
] as const

export type ThemeId = (typeof THEMES)[number]['id']

/** Read the currently active theme id from <html data-theme>. */
export function getActiveTheme(): ThemeId {
  if (typeof document === 'undefined') return 'obsidian'
  const id = document.documentElement.getAttribute('data-theme') as ThemeId | null
  return id === 'obsidian' ? id : 'obsidian'
}

/** Look up a theme entry by id, or fall back to the first theme. */
export function getTheme(id: string) {
  return THEMES.find((t) => t.id === id) ?? THEMES[0]
}
