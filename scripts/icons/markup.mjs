/* scripts/icons/markup.mjs — the words and the small drawings that go with the sport icons.
 *
 * Two things live here because two builders need them and neither should import the other:
 * the alt text for each poster, and the 16px tab glyphs. No geometry, no file reads.
 *
 * THE TAB GLYPHS are the same nine objects, drawn down to a few strokes on a 24-unit grid. They
 * are static inline SVG in the sport tab bar, in the link's own colour (currentColor), so hover
 * and the current-tab state colour them for free (the tennis ball alone also carries its felt
 * fill, see ICON_ONLY below). There is never a canvas in the tab bar: it
 * scrolls sideways, and six WebGL contexts in a guarded scroller is a risk with no reader benefit.
 * index.html and football/index.html carry a hand copy of the nine; scripts/test/sport-icon.test.mjs fails if it drifts.
 *
 * Generic objects only. No crest, maker's mark, number or livery, here or in the meshes.
 */
export const SPORT_ICON_ALT = {
  football: "A football with dark and light panels",
  nfl: "An American football with white laces",
  f1: "A single-seater racing car",
  tennis: "A tennis ball",
  golf: "A golf ball",
  basketball: "A basketball",
  baseball: "A baseball with stitched seams",
  combat: "A pair of boxing gloves",
  hockey: "An ice hockey puck and stick",
};

/* ICON-ONLY COLOURS (founder, 21 Nov 2026). Optic yellow tennis felt is a colour the site's token
   set does not hold and must not gain: it is used on the tennis icon (mesh, poster, tab glyph)
   and nowhere else. It lives here, never in a shared CSS token block (check-tokens.mjs guards
   those), and the runtime finds no custom property by these names, so it uses the hex baked into
   the GLB. Three steps of one hue: lit, mid, shadow. */
export const ICON_ONLY = {
  "icon-tennis-felt": "#D3E03C",
  "icon-tennis-felt-mid": "#BCCB2A",
  "icon-tennis-felt-shadow": "#98A61E",
};

const BALL = '<circle cx="12" cy="12" r="9.25"/>';
export const SPORT_GLYPHS = {
  football: `${BALL}<path fill="currentColor" d="M12 8.2l3.6 2.6-1.4 4.3H9.8l-1.4-4.3z"/><path d="M12 8.2V3M15.6 10.8l4.9-1.6M14.2 15.1l3 4.1M9.8 15.1l-3 4.1M8.4 10.8L3.5 9.2"/>`,
  nfl: '<path d="M4.3 19.7C2.8 12.6 7.8 4.9 19.7 4.3c1.5 7.1-3.5 14.8-15.4 15.4z"/><path d="M9.4 14.6l5.2-5.2M10 12.6l1.4 1.4M11.6 11l1.4 1.4M13.2 9.4l1.4 1.4"/>',
  f1: '<circle cx="6.6" cy="16.2" r="2.9"/><circle cx="17.6" cy="16.6" r="2.5"/><path d="M2.4 8.2h3.8M3.4 8.2v5.2M3.4 13.2h4.2l2.6-3.4h2.6l1.9 3 6.5 2.5M9.9 16.4h4.9M20.3 18.2h2.4"/>',
  // The one glyph with a colour of its own: the felt fill. Outline and seams stay the link's colour.
  tennis: `<circle cx="12" cy="12" r="9.25" fill="${ICON_ONLY["icon-tennis-felt"]}"/><path d="M5.3 5.6Q10.9 12 5.3 18.4M18.7 5.6Q13.1 12 18.7 18.4"/>`,
  golf: '<circle cx="12" cy="9.4" r="6.9"/><path d="M9.2 18.6h5.6M12 18.6v3.2"/><path stroke-width="1.9" d="M9.6 7.4h0M13 6.4h0M15.4 9h0M11.6 10h0M8.6 11h0M13.8 12.4h0M10.6 13.2h0"/>',
  basketball: `${BALL}<path d="M12 2.75v18.5M2.75 12h18.5M5.4 5.5Q9.3 12 5.4 18.5M18.6 5.5Q14.7 12 18.6 18.5"/>`,
  // The two seams curving in from the edges, with a few stitch ticks across each (D-2026-12-03a).
  baseball: `${BALL}<path d="M6.4 4.6Q10.6 12 6.4 19.4M17.6 4.6Q13.4 12 17.6 19.4"/><path stroke-width="1.2" d="M7.4 7.2l1.6-.7M8.3 10.4l1.7-.3M8.3 13.6l1.7.3M7.4 16.8l1.6.7M16.6 7.2l-1.6-.7M15.7 10.4l-1.7-.3M15.7 13.6l-1.7.3M16.6 16.8l-1.6.7"/>`,
  // A glove side on, knuckles up and to the right, the thumb tucked in front, the cuff below (10 Dec 2026).
  combat: '<path d="M3.4 12.2c-.9-1.6-.5-3.5 1-4.3L7.6 6c1-2 3-3.1 5.3-3.1 3.6 0 6.3 2.6 6.3 6.2v1.5c0 2.4-1.2 4.2-3.1 5.2"/><path d="M7.6 6c1.4.9 1.8 2.8.9 4.2l-.7 1.1c-.8 1.3-2.6 1.6-3.8.7"/><path d="M8.2 16.2v4.3h7.6v-4.6"/><path d="M8.2 16.2c-2.3-.5-3.9-1.9-4.8-4"/>',
  // A stick coming down from the top left to its blade, the puck in front of it (10 Dec 2026).
  hockey: '<path d="M4.2 3.4l7.4 12.6h8.6"/><ellipse cx="8.2" cy="17.6" rx="5" ry="2"/><path d="M3.2 17.6v1.4c0 1.1 2.2 2 5 2s5-.9 5-2v-1.4"/>',
};

export function sportGlyph(key) {
  const d = SPORT_GLYPHS[key];
  if (!d) return "";
  return `<svg class="sportnav__glyph" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${d}</svg>`;
}
