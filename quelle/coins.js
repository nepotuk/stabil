// Münzen als SVG. Jedes Motiv wird dreimal gezeichnet (Licht, Schatten, Fläche), so entsteht das Relief.
const METAL = {
  cu: ['#ffd9b8', '#e07a3f', '#96401a', '#3f1405'],
  ms: ['#fff2b0', '#d9a92f', '#8a5f10', '#3a2502'],
  ag: ['#ffffff', '#c3cad4', '#727c8c', '#1f2530'],
  au: ['#fff6c0', '#ffc21f', '#b87400', '#4a2700'],
  blank: ['#a6abb3', '#6b7078', '#44484f', '#23262b'],
};
METAL.bi = METAL.au;
const L = 'fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width=';
const MOTIF = {
  'Schlüssel': `<path fill-rule="evenodd" d="M-13-20a13 13 0 1 0 0 26 13 13 0 0 0 12-8h23v10h7V-2h4v-8H-1a13 13 0 0 0-12-10zM-15-12a5 5 0 1 1 0 10 5 5 0 0 1 0-10z"/>`,
  'Faust': `<path d="M-19-14q0-5 4.500-5t4.500 5v9h1.500v-13q0-5 4.500-5t4.500 5v13H2v-13q0-5 4.500-5t4.500 5v13h1.500v-10q0-5 4-5t4 5V2q0 7-5 11v9h-24v-8q-12-7-12-15V-4q0-3 3-3h9q5 0 5 4.500T-8 2h-6v2.500h7Q0 4.500 0-2v-3h-19z"/>`,
  'Sneaker': `<path d="M-28-18q6 5 13 0l4-2 16 14q4 3 12 3 11 1 11 8h-56z"/><path d="M-28 7.500h57q0 6-6 6h-46q-5 0-5-6z"/><path ${L}"0" d=""/>`,
  'Hantel': `<path d="M-13-10h26v6h-26zM-22-23h8v32h-8zM14-23h8v32h-8zM-30-17h6.500v20h-6.500zM23.500-17h6.500v20h-6.500z"/>`,
  'Block': `<path fill-rule="evenodd" d="M-26-14h15v27h-15zM-22-10v5h7v-5zM-22-1v5h7v-5zM-9-29H9v42H-9zM-5-25v5h4v-5zM1-25v5h4v-5zM-5-16v5h4v-5zM1-16v5h4v-5zM-5-7v5h4v-5zM1-7v5h4v-5zM11-20h15v33H11zM15-16v5h7v-5zM15-7v5h7v-5z"/>`,
  'Boombox': `<path fill-rule="evenodd" d="M-29-16h58v29h-58zM-15-10a9 9 0 1 0 .1 0zM15-10a9 9 0 1 0 .1 0zM-4-11v5h8v-5z"/><circle cx="-15" cy="-1" r="4"/><circle cx="15" cy="-1" r="4"/><path ${L}"3.500" d="M-18-18v-8h36v8"/>`,
  'Mikro': `<g transform="rotate(38 0 -7)"><circle cy="-22" r="12"/><path d="M-10-7h20l-4 31q-6 4-12 0z"/></g>`,
  'Bahn': `<path fill-rule="evenodd" d="M-13-30h26q7 0 7 7v26q0 6-6 6h-28q-6 0-6-6v-26q0-7 7-7zM-14-23v13h28v-13zM-12-4.500a3.500 3.500 0 1 0 .1 0zM12-4.500a3.500 3.500 0 1 0 .1 0z"/><path ${L}"3.400" d="M-11 10l-6 6M11 10l6 6"/>`,
  'Blitz': `<path d="M7-32l-25 27h14l-6 21 26-29H1z"/>`,
  'Flügel': `<path id="fl" d="M-2 10C-2-10-12-26-31-28c1 7 4 11 8 13-3 0-5 0-6-1 1 7 5 11 10 12-2 1-4 1-6 0 3 7 11 9 23 14z"/><path transform="scale(-1 1)" d="M-2 10C-2-10-12-26-31-28c1 7 4 11 8 13-3 0-5 0-6-1 1 7 5 11 10 12-2 1-4 1-6 0 3 7 11 9 23 14z"/>`.replace('id="fl" ', ''),
  'Krone': `<path d="M-27-21l14 13L0-29l13 21 14-13-5 27h-44z"/><path d="M-22 8.500h44v5h-44z"/>`,
  'Diamant': `<path fill-rule="evenodd" d="M-17-26h34l12 14L0 16l-29-28zM-14-22l-6 8h9zM-7-22l-3 8H10l-3-8zM14-22l-3 8h9zM-19-10L-3 6l-7-16zM-6-10L0 7l6-17zM10-10L3 6l16-16z"/>`,
  'Doppelkrone': `<path d="M-19-31l10 8 9-12 9 12 10-8-4 17h-30z"/><path d="M-29-10l14 7L0-12l15 9 14-7-5 24h-48z"/>`,
  'Anker': `<path ${L}"4" d="M0-17v30M-10-9h20M-19 0c1 9 9 13 19 13s18-4 19-13"/><circle cy="-22" r="4.5" ${L}"3.5"/><path d="M-24 3l5-9 5 8zM24 3l-5-9-5 8z"/>`,
  'Leuchtturm': `<path d="M-6-12h12l4 26h-20zM-8-17h16v3h-16zM-5-25h10v7h-10zM-6-26l6-5 6 5z"/><path ${L}"2.6" d="M12-22l16-5M12-19l16 3M-12-22l-16-5M-12-19l-16 3"/>`,
  'Zelt': `<path fill-rule="evenodd" d="M0-22l27 34h-54zM0-6l-8 18h16z"/><path ${L}"2.6" d="M-3-26l3 4 3-4"/>`,
  'Berg': `<path d="M-29 12l20-34 9 14 6-9 23 29z"/><circle cx="17" cy="-21" r="4.5"/>`,
  'Jahre': `<path d="M0-30l6.5 15 16.500 1.500-12.500 10.800 3.800 16.200L0 5l-14.300 8.500 3.800-16.200L-23-13.500l16.500-1.500z"/>`,
  'Druck': `<path ${L}"4" d="M-29-2c8 0 10-19 23-19c10 0 14 12 5 14c-5 1-7-5-3-7"/><path ${L}"3.4" d="M-29 7c7 0 7-5 14.500-5s7.500 5 14.500 5 7.500-5 14.500-5 7.500 5 14.500 5M-22 15c6 0 6-4 11-4s6 4 11 4 6-4 11-4 6 4 11 4"/>`,
  'Comeback': `<path ${L}"5" d="M-19-2a19 19 0 1 0 5-19"/><path d="M-24-29l4 18 15-9z"/><path d="M-7-5L0-14l7 9H3.500V6h-7V-5z"/>`,
  'Ehrlich': `<path d="M-2-14c-8-6-17-7-26-5v27c9-2 18-1 26 5zM2-14c8-6 17-7 26-5v27c-9-2-18-1-26 5z"/>`,
  'Rücken': `<circle cx="-11" cy="-19" r="7"/><path d="M-24 13c0-17 5-22 13-22s11 4 12 9c-5 3-7 7-7 13z"/><circle cx="12" cy="-15" r="6"/><path d="M-2 13c0-13 6-19 14-19s13 6 13 19z"/>`,
  'Plan': `<path fill-rule="evenodd" d="M-26-22l17-5 18 6 17-5v36l-17 5-18-6-17 5zM-7-21v26M11-15v26"/><path ${L}"0" d=""/>`,
};
function coin(o) { // {n, m, y, top, num, fill 0..1 | undefined, label}
  const [hi, mid, lo, dk] = METAL[o.m], g = 'm-' + o.m, big = String(o.num ?? '');
  const mo = MOTIF[o.y ? 'Jahre' : o.n] || '';
  const fs = o.solo ? (big.length > 4 ? 25 : big.length > 3 ? 31 : big.length > 2 ? 39 : 46) : 17;
  const inner = (o.solo ? '' : `<g transform="translate(0 -5)" fill="currentColor">${mo}</g>`) +
    (big ? `<text y="${o.solo ? 14 : 31}" font-size="${fs}" text-anchor="middle" fill="currentColor">${esc(big)}</text>` : '');
  const relief = `<g style="color:${hi}" opacity=".8" transform="translate(1.100 1.300)">${inner}</g><g style="color:${dk}">${inner}</g>`;
  let rim = `<circle r="94" fill="none" stroke="${lo}" stroke-width="7" stroke-dasharray="2.460 2.460"/>`;
  if (o.fill !== undefined) {
    // Fassung mit Steinen: jeder Stein ist ein Stück Weg zur nächsten Münze
    const N = 36, on = o.fill >= 1 ? N : Math.min(N - 1, Math.round(o.fill * N)); rim = `<circle r="99" fill="${dk}"/><circle r="98" fill="none" stroke="${mid}" stroke-width="1.500"/>`;
    for (let i = 0; i < N; i++) rim += i < on ? `<g class="st" style="--i:${i}" transform="rotate(${i * 360 / N}) translate(0 -90)"><g><path fill="#f3fbff" d="M0-7l5 2 2 5-2 5-5 2-5-2-2-5 2-5z"/><path fill="#9cc3da" d="M0 7l5-2 2-5H0zM-5-5L-7 0h3z"/><path fill="#fff" d="M-3-3h6v6h-6z"/></g></g>` : `<circle r="4.600" fill="#000" fill-opacity=".45" stroke="${lo}" stroke-width="1" transform="rotate(${i * 360 / N}) translate(0 -90)"/>`;
  }
  const R = o.fill !== undefined ? 82 : 91;
  const plate = o.m === 'bi' ? `<circle r="${R - 23}" fill="url(#m-ag)" stroke="${dk}" stroke-width="1"/>` : '';
  const id = 'r' + (++coin.id), rr = R - (o.m === 'bi' ? 15 : 15);
  return `<svg class="coin" viewBox="-100 -100 200 200" ${o.label ? `role="img" aria-label="${esc(o.label)}"` : 'aria-hidden="true"'}>${rim}<circle r="${R}" fill="url(#${g})"/><circle r="${R - 2.500}" fill="none" stroke="${hi}" stroke-opacity=".75" stroke-width="2"/><circle r="${R - 6}" fill="none" stroke="${dk}" stroke-opacity=".55" stroke-width="2.500"/>${plate}<path d="M${-R * .72}-${R * .55}A${R * .9} ${R * .9} 0 0 1 ${R * .3}-${R * .85}C${R * .1}-${R * .3} -${R * .4} 0 -${R * .88} ${R * .15}A${R * .9} ${R * .9} 0 0 1 ${-R * .72}-${R * .55}z" fill="#fff" opacity="${o.m === 'blank' ? .3 : .26}"/>${o.top ? `<defs><path id="${id}" d="M0 ${rr}A${rr} ${rr} 0 1 1 .1 ${rr}"/></defs><text class="ring" fill="${o.m === 'blank' ? hi : dk}" font-size="11"><textPath href="#${id}" startOffset="50%" text-anchor="middle">${esc(o.top)}</textPath></text>` : ''}<g transform="scale(${o.solo ? 1.280 : 1.350}) translate(0 ${o.solo ? 0 : -1})">${relief}</g></svg>`;
}
coin.id = 0;
// Panzerkette, an der die Münze hängt. Breite entspricht der Münze, Glieder liegen auf zwei Bögen
function kette(m) {
  const [hi, mid, lo, dk] = METAL[m], N = 17; let o = '';
  for (const s of [-1, 1]) for (let i = N; i >= 1; i--) {
    const t = i / N, x = s * (14 * t * 2 * (1 - t) + 84 * t * t + 6), y = 318 - 2 * t * (1 - t) * 110 - 330 * t * t, dx = s * (28 * (1 - 2 * t) + 168 * t), dy = -(220 * (1 - 2 * t) + 660 * t), a = Math.atan2(dy, dx) * 57.3 + 28 * s;
    o += `<g transform="translate(${(100 + x).toFixed(1)} ${y.toFixed(1)}) rotate(${a.toFixed(1)})"><ellipse rx="14" ry="8.500" fill="none" stroke="${dk}" stroke-width="8.500"/><ellipse rx="14" ry="8.500" fill="none" stroke="${mid}" stroke-width="5.500"/><path d="M-13-5A14 8.500 0 0 1 9-7" fill="none" stroke="${hi}" stroke-width="2.200" stroke-linecap="round"/><path d="M12 5A14 8.500 0 0 1-8 7.500" fill="none" stroke="${lo}" stroke-width="2.200" stroke-linecap="round"/></g>`;
  }
  return `<svg class="chain" viewBox="0 0 200 340" aria-hidden="true">${o}<circle cx="100" cy="322" r="13" fill="none" stroke="${dk}" stroke-width="10"/><circle cx="100" cy="322" r="13" fill="none" stroke="${mid}" stroke-width="6.500"/><path d="M89 316a13 13 0 0 1 12-7" fill="none" stroke="${hi}" stroke-width="2.500" stroke-linecap="round"/></svg>`;
}
const COINDEFS = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${Object.entries(METAL).map(([k, [h, m, l]]) => `<linearGradient id="m-${k}" x1=".15" y1=".05" x2=".85" y2=".95"><stop offset="0" stop-color="${h}"/><stop offset=".3" stop-color="${m}"/><stop offset=".5" stop-color="${h}" stop-opacity="1"/><stop offset=".62" stop-color="${m}"/><stop offset="1" stop-color="${l}"/></linearGradient>`).join('')}</defs></svg>`;
function esc(s) { return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
