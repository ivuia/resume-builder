/**
 * Fonts bundled with the app (SIL Open Font License, via @fontsource).
 *
 * The .woff2 files are imported from JavaScript so Bun emits them as separate,
 * cacheable files (its CSS bundler would inline them as base64). Only the
 * Latin subsets are shipped; the browser downloads a file only when a page
 * actually uses that family, weight and character range.
 */
import league_spartan_latin_400 from '@fontsource/league-spartan/files/league-spartan-latin-400-normal.woff2';
import league_spartan_latin_ext_400 from '@fontsource/league-spartan/files/league-spartan-latin-ext-400-normal.woff2';
import league_spartan_latin_500 from '@fontsource/league-spartan/files/league-spartan-latin-500-normal.woff2';
import league_spartan_latin_ext_500 from '@fontsource/league-spartan/files/league-spartan-latin-ext-500-normal.woff2';
import league_spartan_latin_600 from '@fontsource/league-spartan/files/league-spartan-latin-600-normal.woff2';
import league_spartan_latin_ext_600 from '@fontsource/league-spartan/files/league-spartan-latin-ext-600-normal.woff2';
import league_spartan_latin_700 from '@fontsource/league-spartan/files/league-spartan-latin-700-normal.woff2';
import league_spartan_latin_ext_700 from '@fontsource/league-spartan/files/league-spartan-latin-ext-700-normal.woff2';
import league_spartan_latin_800 from '@fontsource/league-spartan/files/league-spartan-latin-800-normal.woff2';
import league_spartan_latin_ext_800 from '@fontsource/league-spartan/files/league-spartan-latin-ext-800-normal.woff2';
import questrial_latin_400 from '@fontsource/questrial/files/questrial-latin-400-normal.woff2';
import questrial_latin_ext_400 from '@fontsource/questrial/files/questrial-latin-ext-400-normal.woff2';

const LATIN =
  'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD';
const LATIN_EXT =
  'U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF';

const FACES: [family: string, weight: number, url: string, range: string][] = [
  ['League Spartan', 400, league_spartan_latin_400, LATIN],
  ['League Spartan', 400, league_spartan_latin_ext_400, LATIN_EXT],
  ['League Spartan', 500, league_spartan_latin_500, LATIN],
  ['League Spartan', 500, league_spartan_latin_ext_500, LATIN_EXT],
  ['League Spartan', 600, league_spartan_latin_600, LATIN],
  ['League Spartan', 600, league_spartan_latin_ext_600, LATIN_EXT],
  ['League Spartan', 700, league_spartan_latin_700, LATIN],
  ['League Spartan', 700, league_spartan_latin_ext_700, LATIN_EXT],
  ['League Spartan', 800, league_spartan_latin_800, LATIN],
  ['League Spartan', 800, league_spartan_latin_ext_800, LATIN_EXT],
  ['Questrial', 400, questrial_latin_400, LATIN],
  ['Questrial', 400, questrial_latin_ext_400, LATIN_EXT],
];

export function registerBundledFonts() {
  // In the production build imported URLs are relative to the script ("./x.woff2"),
  // not to the document, so they are resolved against the script's URL. The dev
  // server hands out root-relative URLs ("/_bun/asset/…") and a file:// script
  // URL, so those are resolved against the page instead.
  const scriptBase = /^https?:/.test(import.meta.url) ? import.meta.url : document.baseURI;
  const resolve = (url: string) => new URL(url, url.startsWith('/') ? document.baseURI : scriptBase).href;
  const css = FACES.map(
    ([family, weight, url, range]) =>
      `@font-face{font-family:'${family}';font-style:normal;font-weight:${weight};font-display:swap;src:url("${resolve(url)}") format('woff2');unicode-range:${range};}`,
  ).join('\n');
  const style = document.createElement('style');
  style.dataset.fonts = 'bundled';
  style.textContent = css;
  document.head.appendChild(style);
}
