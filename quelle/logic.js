// Reine Rechenlogik, ohne Oberfläche. Tage sind ganze Kalendertage.
const dn = s => { const [y, m, d] = s.split('-').map(Number); return Date.UTC(y, m - 1, d) / 864e5; };
const iso = n => new Date(n * 864e5).toISOString().slice(0, 10);
const today = () => { const d = new Date(); return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-'); };

/* sub: {last: letzter Konsum vor dem Start, lapses:[{from,to|null}]}
   total  = freie Tage insgesamt, sinkt nie durch Zurücksetzen, nur Konsumtage zählen nicht
   streak = Tage seit dem letzten Konsum
   reached[k] = Datum, an dem der k-te freie Tag erreicht war */
function stats(sub, now = today()) {
  const T = dn(now), used = new Set();
  let open = false, end = dn(sub.last);
  for (const l of sub.lapses || []) {
    const a = dn(l.from), b = l.to ? dn(l.to) : T;
    if (!l.to) open = true;
    for (let d = a; d <= Math.min(b, T); d++) used.add(d);
    end = Math.max(end, Math.min(b, T));
  }
  let total = 0, run = 0, longest = 0; const reached = {};
  for (let d = dn(sub.last) + 1; d <= T; d++) {
    if (used.has(d)) { run = 0; continue; }
    total++; run++; reached[total] = d; if (run > longest) longest = run;
  }
  return { total, streak: run, longest, open, end, reached, had: used.size > 0 };
}
const nextCoin = total => COINS.find(c => c.d > total) || COINS.at(-1);
const prevCoin = total => COINS.filter(c => c.d <= total).at(-1);
const fxOf = (aids, key) => aids.filter(a => a.sub === key && !a.end).map(a => a.fx).filter(Boolean);

// Tage für die Körper-Zeitleiste: ab letztem Konsum, oder ab Ende einer Substitution, je nachdem was später war
function bodyDay(sub, aids, now = today()) {
  const s = stats(sub, now); let from = s.end;
  for (const a of aids) if (a.sub === sub.id && a.end && ['ost', 'nrt', 'taper', 'rez', 'vape'].includes(a.fx)) from = Math.max(from, dn(a.end));
  return s.open ? 0 : Math.max(0, dn(now) - from);
}
function bodyPoints(sub, aids) {
  const fx = fxOf(aids, sub.id);
  return [...(BODY[sub.k] || []).filter(p => !(p[3] || '').split(' ').some(f => f && fx.includes(f))), ...BODY_ALL.filter(p => p[0] !== 180 || bodyDay(sub, aids) < 365)].sort((a, b) => a[0] - b[0]);
}
// Alle verdienten Münzen als {key: Datum|null}
function earned(S, now = today()) {
  const out = {};
  for (const s of S.subs) {
    const st = stats(s, now);
    for (const c of COINS) if (c.d <= st.total) out[s.id + ':' + c.d] = iso(st.reached[c.d]);
    // "Wieder da": 7 freie Tage am Stück nach einem beendeten Eintrag
    const L = (s.lapses || []).filter(l => l.to);
    for (const l of L) {
      const e = dn(l.to), clash = (s.lapses || []).some(o => o !== l && dn(o.from) <= e + 7 && (o.to ? dn(o.to) : 1e9) >= e);
      if (!clash && dn(now) - e >= 7) out['x:wieder:' + l.id] = iso(e + 7);
    }
  }
  if (S.subs.some(s => s.lapses.length) || S.notes?.length) out['x:ehrlich'] = null;
  const w = new Set(S.waves.map(w => w.d)).size;
  for (const n of [1, 5, 20, 50]) if (w >= n) out['x:welle' + n] = null;
  if (S.talked) out['x:allein'] = S.talked;
  if (S.plan.why && S.plan.contact && S.plan.help) out['x:plan'] = null;
  return out;
}
