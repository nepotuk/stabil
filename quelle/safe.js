// Sicherung in einen privaten GitHub-Ordner. Verschlüsselt wird hier auf dem Gerät,
// GitHub und der Besitzer des Ordners sehen nur Datensalat und den Zeitpunkt.
const SAFE = (() => {
  const FILE = 'stand.json', API = 'https://api.github.com', owner = location.hostname.match(/^([\w-]+)\.github\.io$/)?.[1] || (location.hostname === 'localhost' ? 'nutzer' : '');
  const on = !!owner && !window.__store && !!window.crypto?.subtle;
  const PLACES = ['stabil-gast', ...[2, 3, 4, 5, 6].map(i => 'stabil-gast-' + i)];
  const b64 = u => { let s = ''; for (const x of new Uint8Array(u)) s += String.fromCharCode(x); return btoa(s); }, un = s => Uint8Array.from(atob(s.replace(/\s/g, '')), c => c.charCodeAt(0));
  const fail = (art, o = {}) => Object.assign(Error(art), { art, ...o });
  async function ask(t, path, o = {}) {
    let r; try { r = await fetch(API + path, { ...o, cache: 'no-store', signal: AbortSignal.timeout(20000), headers: { Authorization: 'Bearer ' + t, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' } }); } catch { throw fail('offline'); }
    if (r.ok) return r.json();
    throw fail(r.status === 401 ? 'code' : r.status === 404 ? 'fehlt' : r.status === 409 || r.status === 422 ? 'konflikt' : r.status === 403 ? 'rechte' : 'stoerung');
  }
  const raw = async (pw, salt) => b64(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: un(salt), iterations: 6e5 }, await crypto.subtle.importKey('raw', new TextEncoder().encode(pw.normalize('NFC')), 'PBKDF2', false, ['deriveBits']), 256));
  const key = k => crypto.subtle.importKey('raw', un(k), 'AES-GCM', false, ['encrypt', 'decrypt']);
  async function lock(c, text) { const i = crypto.getRandomValues(new Uint8Array(12)); return { v: 1, s: c.s, i: b64(i), d: b64(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: i }, await key(c.k), new TextEncoder().encode(text))) }; }
  async function unlock(k, o) { try { return new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: un(o.i) }, await key(k), un(o.d))); } catch { throw fail('passwort'); } }
  async function read(t, r) { try { const f = await ask(t, `/repos/${r}/contents/${FILE}`); return { sha: f.sha, o: JSON.parse(atob(f.content.replace(/\s/g, ''))) }; } catch (e) { if (e.art === 'fehlt') return null; throw e; } }
  // Findet den Ordner, zu dem der Code passt, und prüft das Passwort am vorhandenen Stand
  async function join(t, pw) {
    let r = ''; for (const p of PLACES) { try { const d = await ask(t, `/repos/${owner}/${p}`); if (!d.private) throw fail('offen'); if (!d.permissions?.push) throw fail('rechte'); r = d.full_name; break; } catch (e) { if (e.art !== 'fehlt') throw e; } }
    if (!r) throw fail('code');
    const f = await read(t, r), s = f?.o.s || b64(crypto.getRandomValues(new Uint8Array(16))), c = { t, r, s, k: await raw(pw, s) };
    return { c, json: f ? await unlock(c.k, f.o) : null };
  }
  // Gleiche Form wie der Konto-Speicher: get, set, delete
  function store(c) {
    let sha;
    const get = async () => { const f = await read(c.t, c.r); sha = f?.sha; const json = f && await unlock(c.k, f.o); return { exists: !!f, data: () => ({ json }) }; };
    const put = async json => { const f = await ask(c.t, `/repos/${c.r}/contents/${FILE}`, { method: 'PUT', body: JSON.stringify({ message: 'Stand', content: btoa(JSON.stringify(await lock(c, json))), ...(sha && { sha }) }) }); sha = f.content.sha; };
    return {
      wait: 4000, get,
      set: async ({ json, at }) => {
        if (sha === undefined) await get();
        try { await put(json); } catch (e) {
          if (e.art !== 'konflikt') throw e;
          const d = await get(), da = d.exists && d.data().json; if (da && (JSON.parse(da).at || 0) > at) throw fail('neuer', { json: da }); // anderes Gerät war später dran
          await put(json);
        }
      },
      delete: async () => { if (sha === undefined) await get(); if (sha) await ask(c.t, `/repos/${c.r}/contents/${FILE}`, { method: 'DELETE', body: JSON.stringify({ message: 'Gelöscht', sha }) }); sha = undefined; },
    };
  }
  const TEXT = { offline: 'Kein Netz. Probiers gleich noch mal.', code: 'Der Code passt nicht. Ganz kopiert? Noch gültig?', rechte: 'Der Code darf hier nicht speichern. Sag dem, der ihn dir gegeben hat: Contents braucht „Read and write“.', offen: 'Der Ordner ist nicht privat. Hier sichern wir nichts.', passwort: 'Falsches Passwort. In dem Ordner liegt schon was.', stoerung: 'GitHub hakt gerade. Später noch mal.', konflikt: 'Hat gehakt. Noch mal probieren.' };
  return { on, join, store, text: e => TEXT[e?.art] || TEXT.stoerung };
})();
