{
const KEY = 'praegung.v1', CK = 'praegung.cloud', GK = 'praegung.safe', $ = s => document.querySelector(s), app = $('#app'), sheet = $('#sheet');
const fresh = () => ({ v: 1, subs: [], aids: [], waves: [], notes: [], moods: {}, minted: {}, plan: { why: '', help: '', contact: '', tel: '' }, talked: null, hide: false, ok: null });
const uid = () => Math.random().toString(36).slice(2, 9);
const ext = window.__store; // gesetzt, wenn die App in Scriptable läuft: dort speichert das Skript
let mem = ext || {}; // Ersatz, falls der Browser keinen Speicher zulässt
const lget = k => { if (ext) return ext[k] ?? null; try { return localStorage.getItem(k); } catch { return mem[k] ?? null; } };
const lset = (k, v) => { if (ext) { v === null ? delete ext[k] : ext[k] = v; return; } try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch { mem[k] = v; } };
const valid = o => o && o.v === 1 && Array.isArray(o.subs) && o.subs.every(s => /^\d{4}-\d\d-\d\d$/.test(s.last));
const parse = t => { try { const o = JSON.parse(t); return valid(o) ? { ...fresh(), ...o } : null; } catch { return null; } };

let S = parse(lget(KEY)), demo = false, D = null, tab = 'heute', cur = null, F = {}, timer = null, cloud = null, cloudErr = null;
const save = () => { if (demo) return; S.at = Date.now(); lset(KEY, JSON.stringify(S)); push(); };

/* Optionale Sicherung, aus bis man sie einschaltet: im Claude-Konto oder verschlüsselt im privaten GitHub-Ordner */
let pushT, chain = Promise.resolve(), waiting = false;
const adopt = o => { S = o; D = null; lset(CK, '1'); lset(KEY, JSON.stringify(S)); if (!sheet.open) render(); };
const send = c => { waiting = false; chain = chain.then(() => cloud.set({ json: c, at: JSON.parse(c).at || 0 })).then(() => { cloudErr = null; S && lset('praegung.gesichert', String(Date.now())); }).catch(e => { const o = e.art === 'neuer' && parse(e.json); o && !demo ? adopt(o) : toastErr(e); }); };
function push() { if (!cloud || demo || !S || lget(CK) !== '1') return; clearTimeout(pushT); waiting = true; pushT = setTimeout(() => send(JSON.stringify(S)), cloud.wait || 600); }
const toastErr = e => { cloudErr = SAFE.on ? SAFE.text(e) : 'Sichern hat gerade nicht geklappt.'; if (tab === 'ich' && !sheet.open) render(); };
async function pull() {
  try {
    const snap = await cloud.get(), d = snap.exists && snap.data(), o = d && parse(d.json);
    if (o && !demo && (!S || (lget(CK) === '1' && (o.at || 0) > (S.at || 0)))) adopt(o);
    else if (S && lget(CK) === '1' && (S.at || 0) > (o?.at || 0)) push(); // letzte Änderung kam nicht mehr an
  } catch (e) { if (SAFE.on) toastErr(e); }
}
(async () => {
  try {
    if (SAFE.on) { const c = JSON.parse(lget(GK) || 'null'); if (!c) return; cloud = SAFE.store(c); }
    else {
      const [db, user] = await Promise.all([window.claude?.use?.('db'), window.claude?.use?.('user')]);
      const id = await user?.id(); if (!db || !id) return;
      cloud = db.doc('data/users/' + id + '/state');
    }
  } catch { cloud = null; return; }
  await pull(); if (tab === 'ich' && !sheet.open) render();
})();
document.addEventListener('visibilitychange', () => { if (!cloud || !SAFE.on || demo) return; if (document.hidden) { if (waiting && S) { clearTimeout(pushT); send(JSON.stringify(S)); } } else if (!sheet.open && !D) pull(); });

/* Helfer */
const de = (s, o = { day: 'numeric', month: 'long', year: 'numeric' }) => new Date(s + 'T12:00').toLocaleDateString('de-DE', o);
const num = n => n.toLocaleString('de-DE');
const tage = n => num(n) + (n === 1 ? ' Tag' : ' Tage');
const nameOf = s => s.name || (s.anon ? 'Meine Strecke' : '') || SUBS.find(x => x.k === s.k)?.n || 'Substanz';
const sub = () => S.subs.find(s => s.id === cur) || S.subs[0];
const pend = () => Object.keys(earned(S)).filter(k => !S.minted[k]);
// Am Tag eines Eintrags und solange Konsum läuft, drängt sich keine Münze auf
const quiet = () => S.notes.some(n => n.d === today()) || S.subs.some(s => s.lapses.some(l => !l.to || l.at === today()));
const risky = s => s.anon || SUBS.find(x => x.k === s.k)?.warn;
const warnText = s => s.anon ? ANONWARN : entzug(esc(nameOf(s)));
// Eine Frage mit eigenem Überspringen. Übersprungene Fragen klappen zu und lassen sich wieder öffnen
const q = (k, t, body, note = '') => { const o = (view ? F : D)?.skip?.[k]; return `<div class="q"><div class="row btw"><span class="t" id="q-${k}">${t}</span><button type="button" class="sk" data-a="skip" data-v="${k}" aria-describedby="q-${k}">${o ? 'Doch beantworten' : 'Überspringen'}</button></div>${o ? `<p class="s">${note || 'Alles klar, übersprungen.'}</p>` : body}</div>`; };
const btn = (a, t, c = '', x = '') => `<button type="button" class="b ${c}" data-a="${a}" ${x}>${t}</button>`;
const chip = (a, t, on, x = '') => `<button type="button" class="chip" data-a="${a}" aria-pressed="${!!on}" ${x}>${t}</button>`;
const telHref = t => 'tel:' + String(t).replace(/[^\d+]/g, '');
const X = `<button type="button" class="x" data-a="close" aria-label="Schließen"><svg viewBox="0 0 24 24"><path d="M5 5l14 14M19 5L5 19"/></svg></button>`;
const hot = () => `<ul class="hot">${HOT.map(([n, t, i]) => `<li><div class="row"><h3>${n}</h3><a href="${telHref(t)}">${t}</a></div><p class="s sm">${i}</p></li>`).join('')}<li><div class="row"><h3>DigiSucht</h3><a href="https://www.suchtberatung.digital" target="_blank" rel="noopener">suchtberatung.digital</a></div><p class="s sm">Kostenlose, anonyme Suchtberatung online</p></li></ul>`;
const subChips = () => S.subs.length > 1 ? `<div class="chips" role="group" aria-label="Substanz">${S.subs.map(s => chip('sub', esc(nameOf(s)), s.id === sub().id, `data-v="${s.id}"`)).join('')}</div>` : '';
function coinInfo(key) {
  const [a, k, l] = key.split(':');
  if (a === 'x') return { ...XCOINS[k], x: 1, k };
  const c = COINS.find(c => c.d === +k), s = S.subs.find(s => s.id === a);
  return { ...c, num: c.y || c.d, t: `${tage(c.d)} frei`, who: s ? nameOf(s) : '', s };
}
const face = (i, top) => coin({ n: i.n, m: i.m, y: i.y, num: i.num, top: top || (i.x ? 'VERDIENT' : i.y ? 'JAHRE FREI' : i.num === 1 ? 'FREIER TAG' : 'FREIE TAGE') });
function line(s, st) {
  const early = st.streak < 7, after = st.had && st.streak < 7, bad = S.moods[today()] === 3;
  const l = LINES.filter(([, t = '', no = '', only = '']) => (st.open ? t === 'ruhig' : t === 'neu' ? after : early || bad ? t === 'ruhig' : t === 'frueh' ? st.streak < 90 : t === 'geld' ? s.cost > 0 : true) && !no.split(' ').includes(s.k) && (!only || only === s.k));
  return l[(dn(today()) + S.subs.indexOf(s)) % l.length][0];
}

/* Seiten */
function home() {
  const s = sub(), st = stats(s), nx = nextCoin(st.total), pv = prevCoin(st.total), p = quiet() ? [] : pend().filter(k => k !== 'x:ehrlich'), left = nx.d - st.total;
  const fill = (st.total - (pv?.d || 0)) / (nx.d - (pv?.d || 0)), aids = S.aids.filter(a => a.sub === s.id && !a.end);
  const bd = bodyDay(s, S.aids), pts = bodyPoints(s, S.aids), now = pts.filter(q => q[0] <= bd).at(-1), nxt = pts.find(q => q[0] > bd), fx = fxOf(S.aids, s.id)[0];
  const mood = S.moods[today()], warn = risky(s) && !s.warnOk && st.streak <= 14 && !fxOf(S.aids, s.id).includes('taper');
  const n = st.total, ohne = s.anon && !s.name ? 'am Stück durchgezogen' : 'ohne ' + esc(nameOf(s)), one = n === 1;
  const pic = p.length
    ? `<button type="button" class="cbtn" data-a="mint" aria-label="Münze prägen"><span class="tilt ready">${coin({ n: coinInfo(p.at(-1)).n, m: 'blank', fill: 1 })}</span></button>`
    : `<button type="button" class="cbtn" data-a="hide" aria-label="${S.hide ? 'Zahl einblenden' : tage(n) + ' frei. Tippen blendet die Zahl aus.'}"><span class="tilt">${S.hide ? coin({ n: nx.n, y: nx.y, m: pv?.m || 'cu', fill }) : coin({ num: n, solo: 1, m: pv?.m || 'blank', fill, top: one ? 'FREIER TAG' : 'FREIE TAGE' })}<span class="sheen"></span></span></button>`;
  const txt = p.length
    ? `<h2>${p.length === 1 ? 'Neue Münze für dich' : p.length + ' Münzen für dich'}</h2><p class="s">Verdient. Hol sie dir.</p>${btn('mint', 'Prägen', 'p', 'style="max-width:340px;margin-top:10px"')}`
    : `<h2>${n ? S.hide ? 'Weiter ' + (s.anon && !s.name ? 'frei' : ohne) : s.anon && !s.name ? tage(n) + ' frei' : `${tage(n)} ${ohne}` : st.open ? 'Du bist hier. Gut.' : 'Heute gehts los'}</h2>
      <p class="s">${S.hide ? '' : st.open ? 'Deine Tage sind noch da.' : st.had ? st.streak ? `${tage(st.streak)} am Stück. Rekord: ${num(st.longest)}` : 'Morgen gehts weiter.' : n ? '' : 'Morgen ist Tag eins.'}${s.cost && n && !S.hide ? `${st.had ? '<br>' : ''}Rund ${num(Math.round(n * s.cost / 7))} € behalten` : ''}</p>`;
  const nextBox = p.length ? '' : `<button type="button" class="next" data-a="tab" data-v="muenzen"><span>${coin({ n: nx.n, y: nx.y, m: nx.m })}</span><span><small>Nächste Münze</small><b>${esc(nx.n)}</b>${S.hide ? '' : left === 1 ? 'Morgen ist sie deine' : 'Noch ' + tage(left)}</span></button>`;
  return `<div class="rays h"></div>${subChips()}<div class="home"><section class="hero"><div class="hang">${kette(pv?.m || 'blank')}${pic}</div>${txt}</section><p class="say">${line(s, st)}</p>${nextBox}</div><div class="white"><div class="stack two">
    ${st.open ? `<section class="panel"><h2>Läuft noch?</h2><p class="s">Wenns vorbei ist, sag kurz wann. Dann gehts weiter.</p>${btn('closeLapse', 'Letzten Tag eintragen')}</section>` : ''}
    ${warn ? `<section class="warn"><h3>Kurz ernst</h3><p>${warnText(s)}</p><div class="row">${btn('hot', 'Hilfe holen')}${btn('warnOk', 'Bin ich durch', '', `data-v="${s.id}"`)}</div></section>` : ''}
    <section class="panel go"><h2>Suchtdruck?</h2><p class="s">Geht vorbei. Drei Minuten, wir warten zusammen.</p>${btn('sos', 'Los', 'p')}</section>
    <section class="panel body"><h2>Was sich ändert</h2>${s.k === 'opioide' ? `<p><b>${TOLKURZ}</b></p>` : ''}${now ? `<p>${now[1]}</p>` : fx ? `<p>${AIDTEXT[fx][0]}</p>` : `<p class="s">${nxt ? 'Ab Tag ' + nxt[0] + ' steht hier was.' : ''} ${BODY_NOTE[s.k] || ''}</p>`}${btn('tab', 'Alles sehen', '', 'data-v="koerper"')}</section>
    ${aids.length ? `<section class="panel sup"><h2>Deine Hilfe</h2>${aids.map(a => `<p>${esc(a.n)}${a.since ? `, seit ${tage(Math.max(0, dn(today()) - dn(a.since)))}` : ''}. <span class="s">Zählt nicht als Konsum.</span></p>`).join('')}</section>` : ''}
    ${S.moodSkip === today() ? '' : `<section class="panel mood"><div class="row btw"><h2>Wie läufts?</h2>${mood === undefined ? '<button type="button" class="sk" data-a="moodSkip">Überspringen</button>' : ''}</div><div class="moods">${['Stabil', 'Geht', 'Zäh', 'Mies'].map((m, i) => `<button type="button" data-a="mood" data-v="${i}" aria-pressed="${mood === i}">${m}</button>`).join('')}</div>${mood === 3 ? '<p>Gut, dass dus sagst. Willst du mit wem reden?</p>' + btn('hot', 'Nummern zeigen') : mood === 2 ? '<p class="s">Zähe Tage zählen genauso.</p>' : ''}</section>`}
    </div>${btn('lapse', 'Doch konsumiert? Trags ein', 'q', 'style="margin-top:20px"')}</div>`;
}
function coinsPage() {
  const E = earned(S), s = sub(), st = stats(s), nx = nextCoin(st.total);
  const list = COINS.filter(c => !c.y || c.d <= Math.max(st.total, 1096)), wieder = Object.keys(S.minted).filter(k => k.startsWith('x:wieder:'));
  const cell = (key, i, on, sml) => `<button type="button" data-a="coin" data-v="${key}" class="${on ? '' : 'off'}" ${on ? '' : 'disabled'}>${on ? face(i) : coin({ n: i.n, y: i.y, num: i.num, m: 'blank' })}<span>${esc(i.n)}</span><small>${sml}</small></button>`;
  const got = Object.keys(S.minted).length;
  return `<div class="stack g24"><h1>${got ? (got === 1 ? 'Eine Münze' : got + ' Münzen') : 'Noch keine Münze'}</h1><p class="s">Deine bleiben deine. Egal was kommt.</p>${pend().length ? btn('mint', `${pend().length === 1 ? 'Eine Münze' : pend().length + ' Münzen'} prägen`, 'p') : ''}
    ${subChips()}</div><div class="white"><div class="stack g24"><section class="stack"><h2>${s.anon && !s.name ? 'Freie Tage' : 'Ohne ' + esc(nameOf(s))}</h2><div class="tray">${list.map(c => { const k = s.id + ':' + c.d, on = S.minted[k]; return cell(k, coinInfo(k), on, on ? '' : c === nx ? `noch ${tage(c.d - st.total)}` : k in E ? 'bereit' : tage(c.d)); }).join('')}</div></section>
    <section class="flat"><h2>Extra verdient</h2><div class="tray">${Object.entries(XCOINS).map(([k, c]) => { const key = k === 'wieder' ? wieder.at(-1) || 'x:wieder' : 'x:' + k, on = S.minted[key]; return cell(key, { ...c, x: 1 }, on, k === 'wieder' && wieder.length > 1 ? wieder.length + ' mal' : c.num && !on ? `${new Set(S.waves.map(w => w.d)).size} von ${c.num}` : on ? '' : c.t); }).join('')}</div></section></div></div>`;
}
function bodyPage() {
  const s = sub(), d = bodyDay(s, S.aids), P = bodyPoints(s, S.aids), past = P.filter(p => p[0] <= d), next = P.filter(p => p[0] > d), fxs = [...new Set(fxOf(S.aids, s.id))];
  const when = n => n < 60 ? 'Tag ' + n : n < 365 ? Math.round(n / 30.4) + ' Monate' : n < 700 && n % 365 ? Math.round(n / 30.4) + ' Monate' : Math.round(n / 365) === 1 ? '1 Jahr' : Math.round(n / 365) + ' Jahre';
  const li = (p, on) => `<li class="${on ? 'on' : ''}"><b>${when(p[0])}</b><p>${p[1]}</p></li>`, st = stats(s), src = [...new Set([...P.map(p => p[2]), ...fxs.map(f => AIDTEXT[f][1])].filter(Boolean))];
  return `<div class="stack">${subChips()}<h1>Was sich ändert</h1><p class="s">Schnitt aus Studien. Bei dir kanns anders laufen.${s.unk && !st.had ? ' Gezählt ab deinem Start hier.' : ''}</p></div><div class="white"><div class="stack g24">
    ${s.k === 'opioide' ? `<section class="warn"><p>${TOLKURZ}</p></section>` : ''}${fxs.map(f => `<section class="panel"><h3>Mit deiner Hilfe</h3><p>${AIDTEXT[f][0]}</p></section>`).join('')}
    ${past.length ? `<section class="panel now"><h2>Gerade</h2><p class="big">${past.at(-1)[1]}</p></section>` : ''}
    ${next.length ? `<section class="stack"><h2>Kommt noch</h2><ul class="tl">${next.map(p => li(p)).join('')}</ul></section>` : ''}
    ${past.length > 1 ? `<details><summary>Schon geschafft (${past.length - 1})</summary><ul class="tl">${past.slice(0, -1).reverse().map(p => li(p, 1)).join('')}</ul></details>` : ''}
    ${BODY_NOTE[s.k] ? `<p class="s">${BODY_NOTE[s.k]}</p>` : ''}${src.length ? `<details><summary>Quellen</summary><ul class="src">${src.map((u, i) => `<li><a href="${u}" target="_blank" rel="noopener">${i + 1}. ${new URL(u).hostname.replace('www.', '')}</a></li>`).join('')}</ul></details>` : ''}</div></div>`;
}
function mePage() {
  const days = [...Array(14)].map((_, i) => iso(dn(today()) - 13 + i)), P = S.plan;
  const log = [...S.subs.flatMap(s => s.lapses.map(l => ({ d: l.from, t: `${esc(nameOf(s))}${l.to && l.to !== l.from ? ', bis ' + de(l.to, { day: 'numeric', month: 'long' }) : l.to ? '' : ', läuft noch'}`, i: l.trig?.length ? 'Davor: ' + l.trig.join(', ') : '', a: 'delLapse', v: s.id + ':' + l.id }))), ...S.notes.map(n => ({ d: n.d, t: 'Eintrag ohne Substanz', i: n.trig?.length ? 'Davor: ' + n.trig.join(', ') : '', a: 'delNote', v: n.id })), ...S.waves.map(w => ({ d: w.d, t: 'Druck ausgehalten', i: w.a != null && w.b != null ? `Stärke ${w.a}, danach ${w.b}` : '', a: 'delWave', v: w.id }))].sort((a, b) => a.d < b.d ? 1 : -1);
  return `<div class="stack g24"><h1>Deins</h1></div><div class="white"><div class="stack g24"><div class="stack two g24">
   <section class="panel"><h2>Dein Plan</h2>${P.why || P.help || P.contact ? `<div class="stack">${P.why ? `<p><span class="s sm">Warum</span><br>${esc(P.why)}</p>` : ''}${P.help ? `<p><span class="s sm">Was hilft</span><br>${esc(P.help)}</p>` : ''}${P.contact ? `<p><span class="s sm">Wen anrufen</span><br>${esc(P.contact)} ${P.tel ? `<a href="${telHref(P.tel)}">${esc(P.tel)}</a>` : ''}</p>` : ''}</div>` : '<p class="s">Warum du das machst, was hilft, wen du anrufst. Schreibs auf, solange es ruhig ist.</p>'}${btn('plan', P.why ? 'Ändern' : 'Plan machen')}</section>
   <section class="panel"><h2>Weg von</h2>${S.subs.map(s => `<div class="row btw"><p>${esc(nameOf(s))}<br><span class="s sm">${tage(stats(s).total)} frei</span></p><button type="button" class="chip" data-a="editSub" data-v="${s.id}" aria-label="${esc(nameOf(s))} ändern">Ändern</button></div>`).join('')}${btn('addSub', 'Dazu packen')}</section>
   <section class="panel"><h2>Deine Hilfe</h2><p class="s">Substitution und Entwöhnung zählen nie als Konsum.</p>${S.aids.map(a => `<div class="row btw"><p>${esc(a.n)}<br><span class="s sm">${a.end ? 'beendet am ' + de(a.end) : a.since ? 'seit ' + de(a.since) : 'läuft'}</span></p><button type="button" class="chip" data-a="editAid" data-v="${a.id}" aria-label="${esc(a.n)} ändern">Ändern</button></div>`).join('')}${btn('addAid', 'Dazu packen')}</section>
   <section class="panel"><h2>Letzte 14 Tage</h2>${days.some(d => d in S.moods) ? `<div class="week" role="img" aria-label="Stimmung der letzten 14 Tage">${days.map(d => d in S.moods ? `<i style="height:${100 - S.moods[d] * 25}%"></i>` : '<i class="no"></i>').join('')}</div><p class="s sm">Hoch ist stabil, niedrig ist mies.</p>` : '<p class="s">Sag auf der Startseite, wies läuft. Dann siehst dus hier.</p>'}</section></div>
   <section class="flat"><h2>Verlauf</h2>${log.length ? [log.slice(0, 4), log.slice(4, 60)].map((L, i) => L.length ? `${i ? `<details><summary>Ältere anzeigen (${L.length})</summary>` : ''}<ul class="stack">${L.map(l => `<li class="row btw"><p>${de(l.d, { day: 'numeric', month: 'long' })}: ${l.t}${l.i ? `<br><span class="s sm">${esc(l.i)}</span>` : ''}</p><button type="button" class="chip" data-a="${l.a}" data-v="${l.v}">Löschen</button></li>`).join('')}</ul>${i ? '</details>' : ''}` : '').join('') : '<p class="s">Noch nichts eingetragen.</p>'}</section>
   <section class="flat"><h2>Einstellungen</h2><h3 id="desT">Design</h3><div class="des" role="group" aria-labelledby="desT">${DESIGNS.map(([k, n]) => `<button type="button" data-a="design" data-v="${k}" aria-pressed="${design() === k}"><span class="sw d-${k}"><span class="rays"></span>${coin({ n: 'Krone', m: 'au' })}</span>${n}</button>`).join('')}</div><label class="check"><input type="checkbox" id="hideN" data-c="hide" ${S.hide ? 'checked' : ''}><span>Zahl auf der Startseite ausblenden</span></label>
   ${SAFE.on && !demo ? `<div class="panel"><h3>Safe</h3>${cloud ? `<p>Läuft. Alles liegt verschlüsselt in deinem Ordner.${+lget('praegung.gesichert') ? ' Zuletzt ' + new Date(+lget('praegung.gesichert')).toLocaleString('de-DE', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }) + '.' : ''}</p>${btn('safeOff', 'Safe trennen')}` : `<p class="s">Handy weg, Tage weg? Nicht mit Safe. Code rein, eigenes Passwort, fertig.</p>${btn('safe', 'Safe anmachen')}`}</div>` : ''}${cloud && !demo && !SAFE.on ? `<label class="check"><input type="checkbox" id="cloudOn" data-c="cloud" ${lget(CK) === '1' ? 'checked' : ''}><span>In meinem Claude-Konto sichern<br><span class="s sm">Dann liegt es nicht mehr nur auf diesem Gerät, geht aber auch nicht verloren.</span></span></label>` : ''}${cloudErr ? `<p role="alert"><b>Nicht gesichert.</b> ${cloudErr} Auf dem Gerät ist alles da.</p>` : ''}
   <p class="s">${SAFE.on && cloud ? 'Gespeichert auf diesem Gerät und verschlüsselt in deinem Safe. Kein Tracking, keine Werbung.' : `${ext ? 'Gespeichert nur auf diesem iPhone. Kein Tracking, keine Werbung. Löschst du Scriptable, ist alles weg.' : 'Gespeichert nur in diesem Browser. Kein Tracking, keine Werbung. Löschst du die Browserdaten, ist alles weg.'} Also ab und zu sichern.`}</p><div class="row">${btn('backup', 'Sichern')}${btn('restore', 'Einlesen')}</div>${btn('wipe', 'Alles löschen', 'q')}
   <p class="s sm">Kein Arzt, keine Therapie. Medikamente änderst du nur mit deiner Praxis. Notfall: 112.</p></section></div></div>`;
}
const ICON = { heute: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', muenzen: '<ellipse cx="12" cy="7" rx="8" ry="3.500"/><path d="M4 7v5c0 2 3.500 3.500 8 3.500s8-1.500 8-3.500V7M4 12v5c0 2 3.500 3.500 8 3.500s8-1.500 8-3.500v-5"/>', koerper: '<path d="M3 12h4l2.500-7 5 14 2.500-7h4"/>', ich: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-5 3.500-7 8-7s8 2 8 7"/>' };
function render() {
  if (!S || D) { const h = onboard(); world(['cu', 'ms', 'ag', 'au', 'bi'][D.step]); app.innerHTML = COINDEFS + h; return; }
  cur = sub().id;
  world(quiet() ? 'rest' : prevCoin(stats(sub()).total)?.m || 'cu');
  const page = { heute: home, muenzen: coinsPage, koerper: bodyPage, ich: mePage }[tab]();
  app.innerHTML = `${COINDEFS}<main>${demo ? `<div class="row btw demo"><span>Erfundenes Beispiel</span><button type="button" data-a="demoEnd">Selbst starten</button></div>` : ''}<div class="top"><span class="brand">Stabil</span><button type="button" class="help" data-a="hot">Hilfe</button></div>${page}</main>
  <nav aria-label="Bereiche"><div>${[['heute', 'Heute'], ['muenzen', 'Münzen'], ['koerper', 'Körper'], ['ich', 'Ich']].map(([k, n]) => `<button type="button" data-a="tab" data-v="${k}" ${tab === k ? 'aria-current="page"' : ''}><svg viewBox="0 0 24 24" aria-hidden="true">${ICON[k]}</svg>${n}</button>`).join('')}</div></nav>`;
  if (tab === 'heute') enterHero();
}

/* Einrichtung. D ist der Entwurf */
function onboard() {
  D ||= { step: 0, ok: false, subs: [], aids: [], why: '', skip: {} };
  const top = `<div class="top">${D.step ? `<button type="button" class="help" data-a="obBack">Zurück</button><span class="dots" role="img" aria-label="Schritt ${D.step} von 4">${[1, 2, 3, 4].map(i => `<i class="${i <= D.step ? 'on' : ''}"></i>`).join('')}</span>` : '<span class="brand">Stabil</span>'}<button type="button" class="help" data-a="hot">Hilfe</button></div>`;
  const go = (t, dis) => btn('obNext', t, 'p', `id="go" ${dis ? 'disabled' : ''}`);
  let mid, end;
  if (D.step === 0) {
    mid = `<div class="stack">${navigator.standalone === false && navigator.maxTouchPoints > 1 ? '<p class="panel"><b>Erst aufs Handy holen: Teilen, dann „Zum Home-Bildschirm“. Danach dort öffnen und loslegen.</b></p>' : ''}<div class="wel hang">${kette('au')}${coin({ n: 'Krone', m: 'au', num: 365, top: 'FREIE TAGE', fill: 1 })}</div><h1>Tage machen. Münzen kassieren.</h1><p>Sag, wovon du weg bist. Wir zählen mit. Für jede Etappe kommt ne Münze an die Kette, und die nimmt dir keiner.</p>
     <label class="check"><input type="checkbox" id="ok" data-c="ok" ${D.ok ? 'checked' : ''}><span>Klar: Das ist kein Arzt und keine Therapie, sondern Motivation. Medikamente ändere ich nur mit meiner Praxis. Notfall: 112.</span></label></div>`;
    end = go('Los', !D.ok) + btn('demo', 'Erst mal gucken', 'q') + (SAFE.on && !cloud ? btn('safe', 'Ich hab einen Code', 'q') : '');
  } else if (D.step === 1) {
    mid = `<div class="stack"><h1>Wovon bist du weg?</h1><p class="s">Geht auch mehreres. Bleibt auf deinem Gerät, solange du die Sicherung nicht anmachst.</p><div class="pick">${SUBS.map(s => `<button type="button" data-a="obSub" data-v="${s.k}" aria-pressed="${D.subs.some(x => x.k === s.k && !x.anon)}">${s.n}${s.sub ? `<small>${s.sub}</small>` : ''}</button>`).join('')}</div>${D.subs.some(s => s.k === 'andere' && !s.anon) ? `<label>Wie nennst du es?<input id="oname" data-i="oname" maxlength="30" value="${esc(D.subs.find(s => s.k === 'andere').name || '')}"></label>` : ''}</div>`;
    end = go('Weiter', !D.subs.some(s => !s.anon)) + btn('obAnon', 'Sag ich nicht', 'q');
  } else if (D.step === 2) {
    mid = `<div class="stack g24"><div class="stack g6"><h1>Wann zuletzt?</h1><p class="s">Ungefähr reicht. Kannst alles überspringen.</p></div>${D.subs.map(s => `<div class="stack">${D.subs.length > 1 ? `<h2>${esc(nameOf(s))}</h2>` : ''}${q('d-' + s.id, 'Letzter Konsum', `<input type="date" id="d-${s.id}" aria-labelledby="q-d-${s.id}" data-i="last" data-v="${s.id}" max="${today()}" value="${s.last}">`, 'Okay, dann ab heute.')}${q('c-' + s.id, 'Was hats pro Woche gekostet? In Euro', `<input id="c-${s.id}" aria-labelledby="q-c-${s.id}" data-i="cost" data-v="${s.id}" inputmode="numeric" maxlength="6" value="${s.cost || ''}">`)}</div>`).join('')}</div>`;
    end = go('Weiter', badDates());
  } else if (D.step === 3) {
    const opts = AIDS.filter(a => a.for.some(k => D.subs.some(s => s.k === k)));
    const w = D.subs.filter(s => risky(s) && (D.skip['d-' + s.id] || dn(today()) - dn(s.last) <= 14) && !D.aids.some(a => a.k === 'taper' && a.sub === s.id));
    mid = `<div class="stack"><h1>Nimmst du was zur Hilfe?</h1><p class="s">Substitution oder Entwöhnungsmittel. Ist Behandlung, zählt nie als Konsum.</p>${opts.length ? `<div class="pick">${opts.flatMap(a => D.subs.filter(s => a.for.includes(s.k)).map(s => `<button type="button" data-a="obAid" data-v="${a.k}:${s.id}" aria-pressed="${D.aids.some(x => x.k === a.k && x.sub === s.id)}">${a.n}<small>${a.sub || 'bei ' + esc(nameOf(s))}</small></button>`)).join('')}</div>` : ''}<p class="s sm">Was anderes? Geht später unter „Ich“.</p>
     ${w.length ? `<section class="warn"><h3>Kurz ernst</h3><p>${w[0].anon ? ANONWARN : entzug(w.map(s => esc(nameOf(s))).join(' oder '))}</p>${btn('hot', 'Hilfe holen')}</section>` : ''}</div>`;
    end = go(D.aids.length ? 'Weiter' : 'Nein') + (D.aids.length ? '' : btn('obNext', 'Überspringen', 'q'));
  } else {
    mid = `<div class="stack"><h1>Warum machst du das?</h1><p class="s">Ein Satz nur für dich. Den zeigen wir dir, wenns eng wird.</p><label>Dein Grund<textarea id="why" data-i="why" maxlength="300" placeholder="Zum Beispiel: für meine Kleine da sein.">${esc(D.why)}</textarea></label></div>`;
    end = go('Fertig') + btn('whySkip', 'Überspringen', 'q');
  }
  return `<main class="ob">${D.step ? '' : '<div class="rays"></div>'}${top}${mid}<div class="stack g6">${end}</div></main>`;
}
const badDates = () => D.subs.some(s => !D.skip['d-' + s.id] && !okDate(s.last));
const okDate = d => /^\d{4}-\d\d-\d\d$/.test(d) && d <= today() && d > '1950';
const euro = v => Math.max(0, Math.round(parseFloat(String(v).replace(',', '.')) || 0));
function finish() {
  S = { ...fresh(), ok: new Date().toISOString(), subs: D.subs.map(s => ({ id: s.id, k: s.k, name: s.name?.trim() || '', ...(s.anon && { anon: 1 }), ...(D.skip['d-' + s.id] && { unk: 1 }), last: D.skip['d-' + s.id] ? today() : s.last, cost: D.skip['c-' + s.id] ? 0 : s.cost || 0, lapses: [] })), aids: D.aids.map(a => ({ ...a, since: '' })) };
  S.plan.why = D.why.trim(); D = null; tab = 'heute'; save(); render(); scrollTo(0, 0);
}
function demoState() {
  const T = dn(today()), o = fresh();
  o.subs = [{ id: 'a', k: 'alkohol', name: '', last: iso(T - 97), cost: 45, lapses: [{ id: 'l', from: iso(T - 61), to: iso(T - 61), trig: ['Feiern'], help: [] }] }, { id: 'o', k: 'opioide', name: '', last: iso(T - 412), cost: 0, lapses: [] }, { id: 'n', k: 'nikotin', name: '', last: iso(T - 19), cost: 40, lapses: [] }];
  o.aids = [{ id: 'b', k: 'bupre', n: 'Buprenorphin', fx: 'ost', sub: 'o', since: iso(T - 410) }, { id: 'p', k: 'pflaster', n: 'Nikotinpflaster', fx: 'nrt', sub: 'n', since: iso(T - 19) }];
  o.waves = [3, 8, 12, 20, 31, 40].map((d, i) => ({ id: 'w' + i, d: iso(T - d), a: 7, b: 4 }));
  [1, 0, 1, 2, 1, 1, 0, 3, 2, 1, 0, 0, 1].forEach((m, i) => o.moods[iso(T - 13 + i)] = m);
  o.plan = { why: 'Ich will mich an die Abende erinnern, an denen es schön war.', help: 'Rausgehen, Musik an, Mika schreiben.', contact: 'Mika', tel: '' };
  o.ok = 'demo'; S = o;
  for (const k of Object.keys(earned(o))) if (k !== 'a:90') o.minted[k] = today();
}

/* Blätter */
const open = h => { sheet.className = view === 'mint' ? 'mint' + (F.done ? ' struck' : '') : ''; sheet.innerHTML = `<div class="in">${h}</div>`; if (!sheet.open) sheet.showModal(); sheet.scrollTop = 0; };
const head = t => `<div class="row btw"><h2>${t}</h2>${X}</div>`;
const V = {
  hot: () => head('Hilfe, sofort') + `<p>Wenn du daran denkst, dir etwas anzutun, oder jemand in Gefahr ist: 112 oder die TelefonSeelsorge. Jetzt.</p>${hot()}<section class="warn"><h3>Opioide nach einer Pause</h3><p>${TOLERANZ}</p></section>${S && !D ? btn('talked', 'Hab mit wem geredet') : ''}`,
  sos: () => {
    const P = S.plan, own = P.why || P.help || P.contact ? `<section class="panel">${P.why ? `<p class="big" style="font-size:21px;line-height:1.25">${esc(P.why)}</p>` : ''}${P.help ? `<p><span class="s sm">Was hilft</span><br>${esc(P.help)}</p>` : ''}${P.contact ? `<p>${esc(P.contact)} ${P.tel ? `<a href="${telHref(P.tel)}">${esc(P.tel)}</a>` : ''}</p>` : ''}</section>` : '';
    const lv = k => `<div class="lv" role="group" aria-label="Stärke 0 bis 10">${[...Array(11)].map((_, i) => `<button type="button" data-a="lv" data-k="${k}" data-v="${i}" aria-pressed="${F[k] === i}">${i}</button>`).join('')}</div>`;
    const ents = S.subs.some(s => risky(s) && stats(s).streak <= 14 && !fxOf(S.aids, s.id).includes('taper')), safe = `${ents ? `<section class="warn"><p>Zitterst du stark, schwitzt oder bist verwirrt? Das kann Entzug sein, kein Verlangen. Dann nicht abwarten, sondern Hilfe holen.</p>${btn('hot', 'Hilfe holen')}</section>` : ''}${S.subs.some(s => s.k === 'opioide' || s.anon) ? `<section class="warn"><p>${S.subs.some(s => s.k === 'opioide') ? '' : 'Falls es um Opioide geht: '}${TOLKURZ}</p></section>` : ''}`;
    const foot = btn('hot', 'Lieber mit wem reden', 'q');
    if (F.step === 0) return head('Okay, atmen') + `<p>Du musst nichts entscheiden. Nur kurz warten.</p>${safe}${q('a', 'Wie stark, 0 bis 10?', lv('a'))}${btn('sosGo', 'Drei Minuten, los', 'p')}${own}${foot}`;
    if (F.step === 1) return head('Aussitzen') + `<div class="sea">${[['var(--w)', 60], ['#101113', 84]].map(([c, y]) => `<svg viewBox="0 0 800 190" preserveAspectRatio="none" aria-hidden="true"><path fill="${c}" d="M0 ${y + 30}C60 ${y - 20} 140 ${y - 20} 200 ${y + 30}S340 ${y + 80} 400 ${y + 30} 540 ${y - 20} 600 ${y + 30} 740 ${y + 80} 800 ${y + 30}V190H0z"/></svg>`).join('')}<p id="clock" aria-live="off">3:00</p></div><p id="wtxt" style="min-height:4.500em;font-size:18px">Wo sitzt der Druck? Brust, Bauch, Hände? Lass ihn da.</p>${btn('sosNext', 'Überspringen')}${foot}`;
    if (F.step === 2) return head('Kurzer Check') + `${q('halt', 'Fehlt grad was anderes?', `<div class="pick">${[['Hungrig', 'Iss was. Irgendwas.'], ['Sauer', 'Geh eine Runde, schnell.'], ['Allein', 'Schreib wem. Ein Yo reicht.'], ['Müde', 'Hau dich hin, auch wenns früh ist.']].map(([a, b], i) => `<button type="button" data-a="halt" data-v="${i}" aria-pressed="${F.halt === i}">${a}<small>${F.halt === i ? b : 'antippen'}</small></button>`).join('')}</div>`)}<p>Und geh kurz raus da. Anderer Raum reicht.</p>${own}${q('b', 'Und jetzt?', lv('b'))}${btn('sosEnd', 'Fertig', 'p')}${foot}`;
    const known = F.a != null && F.b != null, better = known && F.b < F.a, high = F.b >= 8, again = !better && F.b;
    return head(better ? 'Runtergekommen' : again ? 'Noch da' : 'Ausgehalten') + `<p>${better ? 'Siehst du. Geht vorbei.' : again ? 'Kommt vor. Noch ne Runde oder ruf wen an.' : 'Reicht für jetzt.'}</p>${high ? btn('hot', 'Wen anrufen', 'p') : ''}${btn('sosAgain', 'Noch ne Runde')}${btn('close', 'Zurück', high ? '' : 'p')}${high ? '' : foot}`;
  },
  mint: () => {
    const all = F.keys, i = coinInfo(all.at(-1)), rest = all.slice(0, -1);
    const txt = esc(i.x ? i.t : `${i.d === 1 ? 'Ein freier Tag' : num(i.d) + ' freie Tage'}, ${i.who}`), blank = coin({ n: i.n, m: 'blank' });
    if (!F.done) return `<div class="rays"></div>${X}<div class="press"><div class="idle">${blank}</div></div><div class="stack" style="text-align:center"><h1>${esc(i.n)}</h1><p>${txt}</p>${btn('strike', 'Draufhauen', 'p')}</div>`;
    const die = `<svg class="die" viewBox="0 0 200 210" aria-hidden="true"><path fill="#3b3e44" d="M62 0h76v120H62z"/><path fill="#6d727b" d="M62 0h16v120H62z"/><path fill="#26282c" d="M8 112h184v84H8z"/><path fill="#565b63" d="M8 112h184v12H8z"/><path fill="var(--w)" d="M8 150h184v12H8z"/></svg>`;
    return `<div class="rays"></div>${X}<div class="press charge"><div class="old">${blank}</div><div class="fl"></div><div class="fl two"></div><div class="hook">${kette(i.m)}</div><div class="new">${face(i)}</div>${die}</div><div class="flash"></div><div class="stack late" style="text-align:center"><h1>${esc(i.n)}</h1><p>${txt}${i.x ? '' : '. Deine.'}</p>${rest.length ? `<p class="s">Dazu geprägt: ${rest.length === 1 ? 'eine weitere' : rest.length + ' weitere'}</p><div class="tray" style="grid-template-columns:repeat(auto-fill,minmax(56px,1fr))">${rest.slice(-15).map(k => `<div>${face(coinInfo(k))}</div>`).join('')}</div>` : ''}${btn('toTray', 'Zu den Münzen', 'p')}</div>`;
  },
  coin: () => {
    const i = coinInfo(F.key), e = earned(S)[F.key], d = e || S.minted[F.key], back = `<svg class="coin bk" viewBox="-100 -100 200 200" aria-hidden="true"><circle r="96" fill="url(#m-${i.m})"/><circle r="88" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="2"/><g fill="${METAL[i.m][3]}" text-anchor="middle"><text y="-14" font-size="15">${i.x ? 'geprägt am' : 'erreicht am'}</text><text y="10" font-size="21">${de(d, { day: 'numeric', month: 'short' })}</text><text y="38" font-size="27">${d.slice(0, 4)}</text></g></svg>`;
    return head(esc(i.n)) + `<button type="button" class="flip shadow" data-a="flip" aria-pressed="false" aria-label="Münze umdrehen"><span>${face(i)}${back}</span></button><p style="text-align:center">${esc(i.x ? i.t : `${i.d === 1 ? 'Ein freier Tag' : num(i.d) + ' freie Tage'}, ${i.who}`)}</p><p class="s sm" style="text-align:center">Antippen zum Drehen</p>`;
  },
  lapse: () => {
    const s = S.subs.find(x => x.id === F.sub), fxs = fxOf(S.aids, s.id), ost = s.k === 'opioide' && fxs.some(f => f === 'ost' || f === 'ntx');
    if (F.step === 0) return head('Respekt, dass dus einträgst') + `<p>Deine Münzen bleiben. Nur die Tage mit Konsum zählen nicht.</p><p class="lab">Körperlich alles okay gerade?</p><div class="row">${btn('lapStep', 'Ja', 'p')}${btn('lapBad', 'Nein')}</div>${btn('lapStep', 'Überspringen', 'q')}`;
    if (F.step === 'bad') return head('Dann jetzt Hilfe holen') + `<section class="warn"><p><b>112</b> bei Atemproblemen, blauen Lippen, Krampf, Brustschmerz, Verwirrtheit, oder wenn du kaum wach bleibst. Sag, was du genommen hast. Die wollen dir nur helfen.</p><a class="b" href="tel:112">112 anrufen</a></section><p>Bleib nicht allein. Eintragen kannst du auch morgen.</p>${btn('lapStep', 'Ich will trotzdem eintragen', 'q')}`;
    if (F.step === 1) return head('Was und wann?') + `${q('sub', 'Welche Substanz?', S.subs.length > 1 ? `<div class="chips w">${S.subs.map(x => chip('lapSub', esc(nameOf(x)), x.id === F.sub, `data-v="${x.id}"`)).join('')}</div>` : `<p>${esc(nameOf(s))}</p>`, 'Okay. Steht nur im Verlauf, dein Zähler läuft weiter.')}${q('when', 'Wann und wie lange?', `<div class="chips w">${[['one', 'Einmal'], ['long', 'Ging länger'], ['open', 'Läuft noch']].map(([k, n]) => chip('lapKind', n, F.kind === k, `data-v="${k}"`)).join('')}</div>
      <label>${F.kind === 'one' ? 'Wann?' : 'Seit wann?'}<input type="date" id="lf" data-i="from" min="${s.last}" max="${today()}" value="${F.from}"></label>${F.kind === 'long' ? `<label>Letzter Tag<input type="date" id="lt" data-i="to" min="${F.from}" max="${today()}" value="${F.to}"></label>` : ''}`, 'Okay, dann für heute.')}
      ${fxs.includes('dsf') ? `<section class="warn"><p>${AIDTEXT.dsf[0]}</p></section>` : ''}${s.k === 'opioide' || s.anon || F.skip.sub ? `<section class="warn"><h3>Wichtig, auch wenns nervt</h3><p>${s.k === 'opioide' && !F.skip.sub ? '' : 'Falls Opioide dabei waren: '}${TOLERANZ}</p>${ost ? '<p>Sag deiner Praxis Bescheid, bevor du die nächste Dosis nimmst.</p>' : ''}</section>` : ''}${(F.skip.sub || risky(s)) && F.kind !== 'one' && !F.skip.when ? `<section class="warn"><h3>Kurz ernst</h3><p>${F.skip.sub ? ANONWARN : warnText(s)}</p></section>` : ''}${F.err ? `<p role="alert"><b>${F.err}</b></p>` : ''}${btn('lapSave', 'Eintragen', 'p')}`;
    if (F.step === 2) return head('Eingetragen') + `${q('trig', 'Was war los?', `<div class="chips w">${TRIG.map(t => chip('trig', t, F.trig.includes(t), `data-v="${t}"`)).join('')}</div>`)}${q('help', 'Was hilft heute?', `<div class="chips w">${HELPS.map(t => chip('helps', t, F.help.includes(t), `data-v="${t}"`)).join('')}</div>`)}${btn('lapDone', 'Weiter', 'p')}`;
    if (F.note) return head('Steht im Verlauf') + `<p>Dein Zähler läuft weiter. Genauer eintragen geht jederzeit.</p>${btn('close', 'Okay', 'p')}${btn('hot', 'Mit wem reden', 'q')}`;
    const st = stats(s);
    return head('Das bleibt deins') + `<p><span class="big">${st.total === 1 ? 'Ein freier Tag' : num(st.total) + ' freie Tage'}</span></p><p>${Object.keys(S.minted).length ? 'Und alle deine Münzen. ' : ''}${st.open ? 'Wenns vorbei ist, trag nur das Datum ein.' : st.streak ? `Aktuelle Strecke: ${tage(st.streak)}.` : 'Morgen ist wieder Tag eins.'}</p>${S.plan.help ? `<p><span class="s sm">Was dir sonst hilft</span><br>${esc(S.plan.help)}</p>` : ''}${st.open ? '' : '<p class="s">Sieben freie Tage, dann gibts die Comeback-Münze.</p>'}${btn('close', 'Okay', 'p')}${btn('hot', 'Mit wem reden', 'q')}`;
  },
  closeLapse: () => head('Letzter Tag mit Konsum') + `<label>Datum<input type="date" id="lt" data-i="to" max="${today()}" value="${F.to}"></label>${F.err ? `<p role="alert"><b>${F.err}</b></p>` : ''}${btn('closeLapseSave', 'Weiter gehts', 'p')}`,
  plan: () => head('Dein Plan') + `<label>Warum machst du das?<textarea id="p-why" data-i="p.why" maxlength="300">${esc(F.p.why)}</textarea></label><label>Was hilft, wenns eng wird?<textarea id="p-help" data-i="p.help" maxlength="300">${esc(F.p.help)}</textarea></label><label>Wen rufst du an?<input id="p-contact" data-i="p.contact" maxlength="60" value="${esc(F.p.contact)}"></label><label>Nummer<input id="p-tel" data-i="p.tel" type="tel" maxlength="30" value="${esc(F.p.tel)}"></label>${btn('planSave', 'Speichern', 'p')}`,
  subForm: () => head(F.id ? esc(nameOf(F)) : 'Substanz ergänzen') + `${F.id ? '' : `<div class="pick">${SUBS.filter(s => s.k === 'andere' || !S.subs.some(x => x.k === s.k)).map(s => `<button type="button" data-a="sfPick" data-v="${s.k}" aria-pressed="${F.k === s.k}">${s.n}${s.sub ? `<small>${s.sub}</small>` : ''}</button>`).join('')}</div>`}${F.k === 'andere' ? `<label>Name<input id="sf-n" data-i="name" maxlength="30" value="${esc(F.name)}"></label>` : ''}${F.id ? `<label>Letzter Konsum vor dem Start<input type="date" id="sf-d" data-i="last" max="${today()}" value="${F.last}"></label>` : q('last', 'Letzter Konsum', `<input type="date" id="sf-d" aria-labelledby="q-last" data-i="last" max="${today()}" value="${F.last}">`, 'Okay, dann ab heute.')}${q('cost', 'Was hats pro Woche gekostet? In Euro', `<input id="sf-c" aria-labelledby="q-cost" data-i="cost" inputmode="numeric" maxlength="6" value="${F.cost || ''}">`)}${F.id ? '<p class="s">Mit einem neuen Datum passen sich deine Münzen an.</p>' : ''}${!F.id && SUBS.find(s => s.k === F.k)?.warn ? `<section class="warn"><p>${entzug(SUBS.find(s => s.k === F.k).n)}</p></section>` : ''}${F.err ? `<p role="alert"><b>${F.err}</b></p>` : ''}${btn('subSave', 'Speichern', 'p')}${F.id && S.subs.length > 1 ? btn('subDel', F.sure ? 'Wirklich samt Münzen entfernen' : 'Substanz entfernen', 'q') : ''}`,
  aidForm: () => {
    const s = S.subs.find(x => x.id === F.sub), opts = AIDS.filter(a => a.for.includes(s.k));
    return head(F.id ? esc(F.n) : 'Unterstützung ergänzen') + `${F.id ? '' : `${S.subs.length > 1 ? `<div class="chips w">${S.subs.map(x => chip('afSub', esc(nameOf(x)), x.id === F.sub, `data-v="${x.id}"`)).join('')}</div>` : ''}<div class="pick">${[...opts, { k: 'eigen', n: 'Etwas anderes', sub: 'ärztlich verordnet' }].map(a => `<button type="button" data-a="afPick" data-v="${a.k}" aria-pressed="${F.k === a.k}">${a.n}${a.sub ? `<small>${a.sub}</small>` : ''}</button>`).join('')}</div>${F.k === 'eigen' ? `<label>Name<input id="af-n" data-i="n" maxlength="40" value="${esc(F.n)}"></label>` : ''}`}<label>Seit <span class="s sm">Freiwillig</span><input type="date" id="af-s" data-i="since" max="${today()}" value="${F.since}"></label>${F.id ? `<label>Beendet am <span class="s sm">Leer lassen, wenn es weiterläuft</span><input type="date" id="af-e" data-i="end" max="${today()}" value="${F.end || ''}"></label><p class="s">Absetzen nur in Absprache mit deiner Praxis. Es gibt dafür bewusst keine Münze, und Weiternehmen kostet nichts.</p>${['ost', 'ntx'].includes(F.fx) ? `<section class="warn"><h3>Nach dem Absetzen</h3><p>${TOLERANZ}</p></section>` : ''}` : ''}${F.err ? `<p role="alert"><b>${F.err}</b></p>` : ''}${btn('aidSave', 'Speichern', 'p')}${F.id ? btn('aidDel', 'Eintrag entfernen', 'q') : ''}`;
  },
  backup: () => head('Sichern') + `<p>Kopier den Text und leg ihn irgendwo ab, wo nur du drankommst. Er ist nicht verschlüsselt.</p><textarea id="bk" readonly rows="5">${esc(JSON.stringify(S))}</textarea>${btn('copy', F.copied || 'Kopieren', 'p')}`,
  restore: () => head('Einlesen') + `<p>Füg deinen gesicherten Text ein. Er ersetzt, was gerade hier steht.</p><label>Gesicherter Text<textarea id="rs" data-i="text" rows="5">${esc(F.text || '')}</textarea></label>${F.err ? `<p role="alert"><b>${F.err}</b></p>` : ''}${btn('restoreGo', 'Einlesen', 'p')}`,
  safe: () => head('Dein Safe') + (F.found ? `<p>In deinem Ordner liegt schon ein Stand. Welchen nehmen wir?</p>${btn('safeLoad', 'Den aus dem Safe', 'p')}${btn('safeKeep', 'Den von diesem Handy')}` : `<p>Verschlüsselt wird auf deinem Handy. Auch wer dir den Code gibt, sieht nur, wann du sicherst. Nicht was.</p><label>Dein Code<input id="sc" type="password" data-i="code" autocomplete="off" autocapitalize="none" placeholder="github_pat_…" value="${esc(F.code)}"></label><label>Eigenes Passwort, mindestens 8 Zeichen<input id="sp" type="password" data-i="pw" autocomplete="new-password" value="${esc(F.pw)}"></label><p class="s">Verrat es keinem und merk es dir gut. Vergessen heißt: Der Safe bleibt zu, auch für uns.</p>${F.err ? `<p role="alert"><b>${F.err}</b></p>` : ''}${btn('safeGo', F.busy ? 'Moment …' : 'Safe anmachen', 'p', F.busy ? 'disabled' : '')}`),
  wipe: () => head('Alles löschen?') + `<p>Tage, Münzen, Verlauf, Plan. Danach ist es weg.</p>${btn('wipeGo', 'Ja, alles löschen')}${btn('close', 'Doch nicht', 'p')}`,
};

const DESIGNS = [['asphalt', 'Asphalt'], ['beton', 'Beton'], ['bahn', 'Bahn'], ['platz', 'Bolzplatz']], GROUND = { asphalt: '#1b1c1e', beton: '#c6c5c0', bahn: '#f6c400', platz: '#17479e' };
const design = () => GROUND[S?.design] ? S.design : 'asphalt';
function world(w) { const d = design(); document.documentElement.className = `w-${w} d-${d}`; document.querySelector('meta[name=theme-color]').content = GROUND[d]; }
const calm = matchMedia('(prefers-reduced-motion: reduce)');
let seen = '';
// Zahl hochzählen und Münze eindrehen, einmal je Substanz und Tag, nicht bei jedem Tippen
function enterHero() {
  const b = app.querySelector('.cbtn'); if (!b) return;
  if (calm.matches) return;
  const n = stats(sub()).total, id = cur + n + pend().length; if (id === seen) return; seen = id;
  b.parentElement.classList.add('drop'); if (S.hide || b.dataset.a === 'mint' || n < 2) return;
  const T = [...b.querySelectorAll('.coin g text')], t0 = performance.now(), f = t => { const p = Math.min(1, (t - t0) / 1100), v = Math.round(n * (1 - (1 - p) ** 4)); for (const x of T) x.textContent = v; if (p < 1 && b.isConnected) requestAnimationFrame(f); }; requestAnimationFrame(f);
}
document.addEventListener('pointermove', e => { const b = e.target.closest?.('.cbtn'); if (!b || calm.matches) return; const r = b.getBoundingClientRect(), t = b.querySelector('.tilt'); t.style.setProperty('--ry', ((e.clientX - r.left) / r.width - .5) * 36 + 'deg'); t.style.setProperty('--rx', (.5 - (e.clientY - r.top) / r.height) * 36 + 'deg'); });
document.addEventListener('pointerout', e => { const t = e.target.closest?.('.cbtn')?.querySelector('.tilt'); t?.style.setProperty('--rx', '0deg'); t?.style.setProperty('--ry', '0deg'); });
function burst() {
  if (calm.matches) return;
  const C = ['#fff', '#ffe9a8', '#ffb52e', getComputedStyle(document.documentElement).getPropertyValue('--w')], R = Math.max(innerWidth, innerHeight) * .55;
  for (let i = 0; i < 90; i++) {
    const d = document.createElement('i'), a = -Math.PI * Math.random() * 1.2 + .3, v = R * (.25 + Math.random() * .85), x = Math.cos(a) * v, y = Math.sin(a) * v * .75, g = innerHeight * .5, t = (x, y) => `translate(${x}px,${y}px)`, r = (x, y) => ` rotate(${Math.atan2(y, x)}rad)`;
    d.className = 'bit'; d.style.cssText = `opacity:0;width:${10 + Math.random() * 26}px;height:${2 + Math.random() * 2.5}px;background:${C[i % 4]}`; sheet.append(d);
    d.animate([{ transform: t(0, 0) + r(x, y), opacity: 1 }, { transform: t(x * .7, y) + r(x, y * .3), opacity: 1, offset: .4 }, { transform: t(x, y + g) + r(x * .3, g) + ' scaleX(.2)', opacity: 0 }], { duration: 700 + Math.random() * 1100, delay: 400, easing: 'cubic-bezier(.1,.7,.5,1)', fill: 'forwards' }).onfinish = () => d.remove();
  }
}
let view = null; const show = (v, f) => { if (f) F = f; view = v; open(V[v]()); }, re = () => { const y = sheet.scrollTop; open(V[view]()); sheet.scrollTop = y; };
sheet.addEventListener('close', () => { clearInterval(timer); view = null; F = {}; render(); });
sheet.addEventListener('click', e => { if (e.target === sheet) sheet.close(); });

const WT = [[170, 'Wo sitzt der Druck? Brust, Bauch, Hände? Lass ihn da.'], [130, 'Steigt? Darf es. Lang ausatmen, länger als ein.'], [90, 'Verändert sich was? Wärmer, enger, wandert es?'], [45, 'Irgendwann kippts. Vielleicht jetzt, vielleicht gleich.'], [0, 'Du bist noch da. Schultern locker.']];
function wave() {
  clearInterval(timer); const end = Date.now() + 18e4;
  timer = setInterval(() => {
    const t = Math.max(0, Math.round((end - Date.now()) / 1000)), c = $('#clock'); if (!c) return clearInterval(timer);
    c.textContent = Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0'); const w = WT.find(x => t >= x[0])[1]; if ($('#wtxt').textContent !== w) $('#wtxt').textContent = w;
    if (!t) { clearInterval(timer); F.step = 2; re(); }
  }, 500);
}
const toggle = (a, v) => a.includes(v) ? a.splice(a.indexOf(v), 1) : a.push(v);
// Münzen anpassen, wenn ein Datum korrigiert oder ein Eintrag gelöscht wurde
const recheck = id => { const e = earned(S); for (const k of Object.keys(S.minted)) if (k.startsWith(id + ':') && !(k in e)) delete S.minted[k]; };
const A = {
  close: () => sheet.close(),
  skip: v => { const o = view ? F : D; o.skip = { ...o.skip, [v]: !o.skip?.[v] }; if (o === F) { if (F.skip[v]) { if (v === 'a' || v === 'b' || v === 'halt') F[v] = null; } F.err = ''; re(); } else render(); (sheet.open ? sheet : app).querySelector(`[data-a=skip][data-v="${v}"]`)?.focus(); },
  design: v => { S.design = v; save(); render(); app.querySelector(`[data-a=design][data-v=${v}]`)?.focus({ preventScroll: true }); },
  moodSkip: () => { S.moodSkip = today(); save(); render(); }, whySkip: () => { D.why = ''; finish(); },
  obAnon: () => { D.subs = [{ id: uid(), k: 'andere', anon: 1, name: '', last: today() }]; D.aids = []; D.step = 2; render(); scrollTo(0, 0); },
  delNote: v => { S.notes = S.notes.filter(n => n.id !== v); save(); render(); }, tab: v => { tab = v; render(); scrollTo(0, 0); }, sub: v => { cur = v; render(); },
  hide: () => { S.hide = !S.hide; save(); render(); },
  hot: () => show('hot'), talked: () => { S.talked ||= today(); save(); sheet.close(); },
  mood: v => { S.moods[today()] === +v ? delete S.moods[today()] : S.moods[today()] = +v; save(); render(); },
  warnOk: v => { S.subs.find(s => s.id === v).warnOk = 1; save(); render(); },
  demo: () => { demoState(); D = null; demo = true; tab = 'heute'; cur = null; render(); scrollTo(0, 0); },
  demoEnd: () => { demo = false; S = parse(lget(KEY)); D = null; cur = null; tab = 'heute'; render(); scrollTo(0, 0); },
  obBack: () => { D.step--; render(); scrollTo(0, 0); }, obNext: () => { if (D.step === 4) return finish(); D.step++; render(); scrollTo(0, 0); },
  obSub: v => { D.subs = D.subs.filter(s => !s.anon); const i = D.subs.findIndex(s => s.k === v); if (i >= 0) { D.aids = D.aids.filter(a => a.sub !== D.subs[i].id); D.subs.splice(i, 1); } else D.subs.push({ id: uid(), k: v, last: today() }); render(); },
  obAid: v => { const [k, s] = v.split(':'), i = D.aids.findIndex(a => a.k === k && a.sub === s), a = AIDS.find(a => a.k === k); i >= 0 ? D.aids.splice(i, 1) : D.aids.push({ id: uid(), k, n: a.n, fx: a.fx || '', sub: s }); render(); },
  sos: () => show('sos', { step: 0, a: null, b: null, skip: {} }), lv: (v, el) => { F[el.dataset.k] = +v; re(); }, halt: v => { F.halt = +v; re(); },
  sosGo: () => { F.step = 1; re(); wave(); }, sosNext: () => { clearInterval(timer); F.step = 2; re(); },
  sosEnd: () => { S.waves.push({ id: uid(), d: today(), a: F.a, b: F.b }); save(); F.step = 3; re(); }, sosAgain: () => { F = { step: 1, a: F.b, b: null, skip: {} }; re(); wave(); },
  mint: () => { const keys = pend(); if (keys.length) show('mint', { keys: [...keys.filter(k => k[1] === ':' && k[0] === 'x'), ...keys.filter(k => !k.startsWith('x:')).sort((a, b) => a.split(':')[1] - b.split(':')[1])] }); },
  strike: () => { for (const k of F.keys) S.minted[k] = today(); save(); F.done = true; const i = coinInfo(F.keys.at(-1)); if (!i.x) world(i.m); re(); if (F.keys.at(-1) !== 'x:ehrlich') burst(); try { navigator.vibrate?.([0, 390, 90, 60, 30]); } catch {} },
  toTray: () => { tab = 'muenzen'; sheet.close(); scrollTo(0, 0); }, coin: v => show('coin', { key: v }), flip: (v, el) => el.setAttribute('aria-pressed', el.getAttribute('aria-pressed') !== 'true'),
  lapse: () => show('lapse', { skip: {}, step: 0, sub: sub().id, kind: 'one', from: today(), to: today(), trig: [], help: [] }),
  lapStep: () => { F.step = 1; re(); }, lapBad: () => { F.step = 'bad'; re(); }, lapSub: v => { F.sub = v; F.err = ''; re(); }, lapKind: v => { F.kind = v; F.err = ''; re(); },
  lapSave: () => {
    const s = S.subs.find(x => x.id === F.sub), to = F.skip.when || F.kind === 'one' ? F.from : F.kind === 'open' ? null : F.to;
    if (F.skip.when) { F.from = today(); F.kind = 'one'; }
    if (F.skip.sub) { F.err = okDate(F.from) ? '' : 'Das Datum stimmt noch nicht.'; if (F.err) return re(); F.note = { id: uid(), d: F.from, trig: [], help: [] }; S.notes.push(F.note); save(); F.step = 2; return re(); }
    if (F.kind === 'one' && F.from === s.last) { F.step = 2; F.none = 1; return re(); }
    F.err = !okDate(F.from) || F.from < s.last ? `Das Datum darf nicht vor dem ${de(s.last)} und nicht in der Zukunft liegen.` : to !== null && (!okDate(to) || to < F.from) ? 'Der letzte Tag liegt vor dem ersten.' : '';
    if (F.err) return re();
    F.lap = { id: uid(), from: F.from, to, at: today(), trig: [], help: [] }; s.lapses.push(F.lap); delete s.warnOk; save(); F.step = 2; re();
  },
  trig: v => { toggle(F.trig, v); re(); }, helps: v => { toggle(F.help, v); re(); },
  lapDone: () => { const l = F.lap || F.note; if (l) { l.trig = F.skip.trig ? [] : F.trig; l.help = F.skip.help ? [] : F.help; save(); } F.step = 3; re(); },
  closeLapse: () => show('closeLapse', { sub: sub().id, to: today() }),
  closeLapseSave: () => { const ls = S.subs.find(s => s.id === F.sub).lapses.filter(l => !l.to); if (!okDate(F.to) || ls.some(l => F.to < l.from)) { F.err = 'Das Datum liegt vor dem Anfang oder in der Zukunft.'; return re(); } ls.forEach(l => l.to = F.to); delete S.subs.find(s => s.id === F.sub).warnOk; save(); sheet.close(); },
  delLapse: v => { const [a, l] = v.split(':'), s = S.subs.find(s => s.id === a); s.lapses = s.lapses.filter(x => x.id !== l); delete S.minted['x:wieder:' + l]; save(); render(); }, delWave: v => { S.waves = S.waves.filter(w => w.id !== v); save(); render(); },
  plan: () => show('plan', { p: { ...S.plan } }), planSave: () => { S.plan = Object.fromEntries(Object.entries(F.p).map(([k, v]) => [k, v.trim()])); save(); sheet.close(); },
  addSub: () => show('subForm', { k: '', name: '', last: today(), cost: 0 }), editSub: v => show('subForm', { ...S.subs.find(s => s.id === v) }), sfPick: v => { F.k = v; F.err = ''; re(); },
  subSave: () => {
    const cost = F.skip?.cost ? 0 : euro(F.cost), unk = !!F.skip?.last; if (unk) F.last = today();
    const old = S.subs.find(s => s.id === F.id);
    F.err = !F.k ? 'Wähl erst eine Substanz.' : !okDate(F.last) ? 'Das Datum stimmt noch nicht.' : old && F.last !== old.last && old.lapses.some(l => l.from <= F.last) ? 'Das Datum liegt nach einem Eintrag im Verlauf. Lösch dort zuerst den Eintrag.' : ''; if (F.err) return re();
    if (old) { if (F.last !== old.last) delete old.unk; Object.assign(old, { last: F.last, cost, name: F.name }); recheck(old.id); } else { const n = { id: uid(), k: F.k, name: (F.name || '').trim(), last: F.last, cost, lapses: [], ...(unk && { unk: 1 }) }; S.subs.push(n); cur = n.id; } save(); sheet.close();
  },
  subDel: () => { if (!F.sure) { F.sure = 1; return re(); } S.subs = S.subs.filter(s => s.id !== F.id); S.aids = S.aids.filter(a => a.sub !== F.id); for (const k of Object.keys(S.minted)) if (k.startsWith(F.id + ':')) delete S.minted[k]; cur = null; save(); sheet.close(); },
  addAid: () => show('aidForm', { sub: sub().id, k: '', n: '', since: today() }), editAid: v => show('aidForm', { ...S.aids.find(a => a.id === v) }), afSub: v => { F.sub = v; F.k = ''; re(); },
  afPick: v => { const a = AIDS.find(a => a.k === v); F.k = v; F.n = a?.n || ''; F.fx = a?.fx || ''; F.err = ''; re(); },
  aidSave: () => { F.err = !F.k || !F.n.trim() ? 'Wähl erst etwas aus oder gib einen Namen ein.' : (F.since && !okDate(F.since)) || (F.end && (!okDate(F.end) || (F.since && F.end < F.since))) ? 'Die Daten passen noch nicht zusammen.' : ''; if (F.err) return re(); const { err, ...a } = F; if (F.id) S.aids = S.aids.map(x => x.id === F.id ? a : x); else S.aids.push({ ...a, id: uid() }); save(); sheet.close(); },
  aidDel: () => { S.aids = S.aids.filter(a => a.id !== F.id); save(); sheet.close(); },
  backup: () => show('backup', {}), copy: () => { const t = $('#bk'), done = m => { const b = sheet.querySelector('[data-a=copy]'); if (b) b.textContent = m; }; t.select(); (navigator.clipboard ? navigator.clipboard.writeText(t.value) : document.execCommand('copy') ? Promise.resolve() : Promise.reject()).then(() => done('Kopiert'), () => done('Text ist markiert, bitte selbst kopieren')); },
  restore: () => show('restore', { text: '' }), restoreGo: () => { const o = parse(F.text.trim()); if (!o || !o.subs.length) { F.err = 'Damit kann ich nichts anfangen. Ist der Text vollständig?'; return re(); } S = o; demo = false; cur = null; save(); sheet.close(); },
  safe: () => show('safe', { code: '', pw: '' }),
  safeGo: async () => {
    const f = F; f.err = !f.code.trim() ? 'Der Code fehlt noch.' : f.pw.length < 8 ? 'Das Passwort ist zu kurz.' : ''; if (f.err) return re();
    f.busy = 1; re();
    try { const { c, json } = await SAFE.join(f.code.trim(), f.pw); if (F !== f) return; f.c = c; const o = json && parse(json); if (o && S) { f.found = o; return re(); } A.safeDone(o); }
    catch (e) { if (F !== f) return; f.busy = 0; f.err = SAFE.text(e); re(); }
  },
  safeDone: o => { lset(GK, JSON.stringify(F.c)); lset(CK, '1'); cloud = SAFE.store(F.c); if (o) { S = o; D = null; cur = null; lset(KEY, JSON.stringify(S)); } sheet.close(); if (S && !o) save(); },
  safeLoad: () => A.safeDone(F.found), safeKeep: () => A.safeDone(null),
  safeOff: () => { clearTimeout(pushT); lset(GK, null); lset(CK, null); cloud = null; cloudErr = null; render(); },
  wipe: () => show('wipe'), wipeGo: () => { clearTimeout(pushT); if (demo) return sheet.close(), A.demoEnd(); if (cloud && lget(CK) === '1') { const c = cloud; chain = chain.then(() => c.delete()).catch(() => {}); } lset(KEY, null); lset(CK, null); lset(GK, null); lset('praegung.gesichert', null); if (SAFE.on) cloud = null; S = null; D = null; tab = 'heute'; sheet.close(); },
};
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && !b.disabled) A[b.dataset.a](b.dataset.v, b); });
document.addEventListener('input', e => {
  const t = e.target, k = t.dataset.i; if (!k) return; const v = t.value;
  if (sheet.open) { if (k.startsWith('p.')) F.p[k.slice(2)] = v; else F[k] = v; return; }
  if (!D) return; const s = D.subs.find(s => s.id === t.dataset.v);
  if (k === 'why') D.why = v; if (k === 'oname') D.subs.find(s => s.k === 'andere').name = v; if (k === 'cost') s.cost = euro(v);
  if (k === 'last') { s.last = v; $('#go').disabled = badDates(); }
});
document.addEventListener('change', e => {
  const k = e.target.dataset.c, on = e.target.checked;
  if (k === 'ok') { D.ok = on; $('#go').disabled = !on; }
  if (k === 'hide') { S.hide = on; save(); }
  if (k === 'cloud') { cloudErr = false; if (on) { lset(CK, '1'); push(); } else { clearTimeout(pushT); lset(CK, null); chain = chain.then(() => cloud.delete()).catch(toastErr); } }
});
let day = today(); document.addEventListener('visibilitychange', () => { if (!document.hidden && day !== today()) { day = today(); if (S && !sheet.open) render(); } });
const start = d => { if (d?.D && !S) D = d.D; if (d?.demo) { demoState(); demo = true; } if (d?.tab) tab = d.tab; render(); };
const h = window.claude?.hot; h?.snapshot?.(() => ({ D, demo, tab }));
h?.ready ? h.ready(start) : start(h?.data ?? {});
}
