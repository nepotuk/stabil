// Stabil für Scriptable. Antippen öffnet die App, als Widget zeigt es die freien Tage.
// Widget-Parameter (freiwillig): Name der Substanz, z. B. Nikotin. Ohne Parameter: die erste.
// Der Name der Substanz steht nie im Widget. Alle Daten bleiben auf diesem iPhone.
const SRC = /*SRC*/;
const fm = FileManager.local(), FILE = fm.joinPath(fm.documentsDirectory(), 'praegung-daten.json');
const load = () => { try { return JSON.parse(fm.readString(FILE)) || {}; } catch (e) { return {}; } };

if (config.runsInWidget) { Script.setWidget(widget()); }
else await app();
Script.complete();

async function app() {
  const store = load(); let last = JSON.stringify(store);
  const wv = new WebView();
  // Links und Telefonnummern außerhalb der App öffnen
  wv.shouldAllowRequest = r => { if (/^(https?|tel):/i.test(r.url)) { Safari.open(r.url); return false; } return true; };
  await wv.loadHTML(SRC.html.replace('/*STORE*/', () => 'window.__store=' + last.replace(/</g, '\\u003c') + ';'));
  const sync = async () => { try { const j = await wv.evaluateJavaScript('JSON.stringify(window.__store)'); if (j && j !== last) { JSON.parse(j); fm.writeString(FILE, j); last = j; } } catch (e) {} };
  const t = Timer.schedule(1000, true, sync);
  await wv.present(true);
  t.invalidate(); await sync();
}

function widget() {
  const L = new Function(SRC.logic + ';return{stats,nextCoin,prevCoin,SUBS,today};')();
  const FIELD = { cu: '#ff6a1f', ms: '#c8ee1c', ag: '#4f9dff', au: '#ff4d88', bi: '#ab84ff', rest: '#93a5ae' };
  const w = new ListWidget(), fam = config.widgetFamily || 'small', lock = fam.startsWith('accessory');
  w.url = URLScheme.forRunningScript();
  const m = new Date(); m.setHours(24, 1, 0, 0); w.refreshAfterDate = m;
  let S = null; try { S = JSON.parse(load()['praegung.v1']); } catch (e) {}
  const [BG, INK] = { beton: ['#c6c5c0', '#141416'], bahn: ['#f6c400', '#141416'], platz: ['#17479e', '#ffffff'] }[S && S.design] || ['#1b1c1e', '#f3f0e9'], ink = new Color(INK);
  const text = (p, t, f, c) => { const x = p.addText(t); x.font = f; if (c) x.textColor = c; x.minimumScaleFactor = .5; x.lineLimit = 1; return x; };
  if (!S || !S.subs || !S.subs.length) { if (!lock) w.backgroundColor = new Color(BG); text(w, lock ? 'Stabil' : 'Antippen und starten', Font.boldSystemFont(lock ? 13 : 16), lock ? null : ink).lineLimit = 3; return w; }
  const want = String(args.widgetParameter || '').trim().toLowerCase(), name = s => (s.name || (L.SUBS.find(x => x.k === s.k) || {}).n || '').toLowerCase();
  const s = S.subs.find(x => want && name(x) === want) || S.subs[0], st = L.stats(s), nx = L.nextCoin(st.total), pv = L.prevCoin(st.total);
  const base = pv ? pv.d : 0, fill = Math.min(1, (st.total - base) / (nx.d - base)), n = S.hide ? nx.n : String(st.total), days = st.total === 1 ? 'freier Tag' : 'freie Tage';
  if (fam === 'accessoryInline') { text(w, S.hide ? 'Nächste: ' + nx.n : n + ' ' + days, Font.boldSystemFont(14)); return w; }
  if (lock) {
    const c = fam === 'accessoryCircular'; if (c) w.addAccessoryWidgetBackground = true;
    const a = text(w, n, Font.heavySystemFont(c ? 24 : 26)), b = text(w, c ? 'frei' : S.hide ? 'als Nächstes' : days, Font.mediumSystemFont(c ? 11 : 13)); if (c) { a.centerAlignText(); b.centerAlignText(); } return w;
  }
  const quiet = (S.notes || []).some(n => n.d === L.today()) || S.subs.some(q => q.lapses.some(l => !l.to || l.at === L.today()));
  const world = quiet ? FIELD.rest : FIELD[pv ? pv.m : 'cu'];
  w.backgroundColor = new Color(BG); w.setPadding(8, 8, 8, 8);
  const im = w.addImage(ring(fill, S.hide ? '' : n, pv ? pv.m : 'blank', world)); im.centerAlignImage();
  if (fam === 'large') im.imageSize = new Size(230, 230);
  w.addSpacer(3);
  const left = nx.d - st.total;
  text(w, S.hide ? 'Nächste: ' + nx.n : fam === 'small' ? days : left === 1 ? `${days}. Morgen: ${nx.n}` : `${days}. Noch ${left} bis ${nx.n}`, Font.boldSystemFont(fam === 'large' ? 18 : 13), ink).centerAlignText();
  return w;
}
function ring(fill, n, metal, world) {
  const M = { cu: ['#ffd9b8', '#e07a3f', '#3f1405'], ms: ['#fff2b0', '#d9a92f', '#3a2502'], ag: ['#ffffff', '#c3cad4', '#1f2530'], au: ['#fff6c0', '#ffc21f', '#4a2700'], bi: ['#fff6c0', '#ffc21f', '#1f2530'], blank: ['#a6abb3', '#6b7078', '#23262b'] }[metal];
  const Z = 360, c = Z / 2, d = new DrawContext(); d.size = new Size(Z, Z); d.opaque = false; d.respectScreenScale = false;
  const disc = (r, col) => { d.setFillColor(new Color(col)); d.fillEllipse(new Rect(c - r, c - r, 2 * r, 2 * r)); };
  disc(178, M[2]);
  for (let i = 0; i < 30; i++) { // Steine: Weg zur nächsten Münze
    const on = i < Math.round(fill * 30), a = i / 30 * 2 * Math.PI, x = c + Math.sin(a) * 160, y = c - Math.cos(a) * 160, dot = (r, col) => { d.setFillColor(new Color(col)); d.fillEllipse(new Rect(x - r, y - r, 2 * r, 2 * r)); };
    if (on) { dot(14, world); dot(11, '#ffffff'); } else dot(9, '#0c0d0f');
  }
  disc(142, M[2]); disc(138, M[0]); disc(130, metal === 'bi' ? '#ffcb2b' : M[1]); if (metal === 'bi') disc(104, '#dfe8f7');
  if (n) {
    const f = n.length > 3 ? 84 : n.length > 2 ? 104 : 128; d.setFont(Font.blackSystemFont(f)); d.setTextAlignedCenter();
    d.setTextColor(new Color('#ffffff', .85)); d.drawTextInRect(n, new Rect(-3, c - f * .6 - 3, Z, f * 1.3));
    d.setTextColor(new Color(M[2])); d.drawTextInRect(n, new Rect(0, c - f * .6, Z, f * 1.3));
  }
  return d.getImage();
}
