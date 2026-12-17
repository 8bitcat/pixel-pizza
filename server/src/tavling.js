// Veckans pizzatävling (s5, 0.7.3). Varje vecka (måndag 00:00 UTC till nästa måndag) har ett tema: stark, söt eller
// vegetarisk, i tur och ordning. Spelaren gör en pizza i verkstaden och provpanelen (js/taste.js contestScore) ger
// 0–100 poäng; telefonen skickar poängen hit och servern sparar spelarens bästa för veckan. Topplistan visar en själv
// och ens vänner. Poängen räknas i telefonen (det är en topplista bland vänner, inget med priser), servern bara
// klämmer den till 0–100 och begränsar hur ofta man får skicka.
//
//   POST /van/tavling/skicka { kod, hemlig, poang, pizza: { namn, ing: [id] } }
//        → { vecka, tema, slut, poang (veckans bästa), nytt (true om den här slog det förra) }
//   POST /van/tavling/lista  { kod, hemlig }
//        → { vecka, tema, slut, lista: [{ kod, namn, poang, pizza, ing, jag }] }   jag + vännerna, bäst först
// fel: 'nyckel' (403), 'manga' (429), 'poang' (400)
// Lagring: tv:<vecka>:<kod> = { p, pz, ing, t, n }  (n = spelarens namn när poängen skickades). Två veckor gamla rensas.
import { Vanner as _Bas, DemoLogik } from './demo.js';
import { CORS, rentNamn } from './vanner.js';

const DYGN = 864e5, TIMME = 36e5;
export const TEMAN = ['stark', 'sot', 'veg'];
export const veckaAv = (nu) => Math.floor((nu / DYGN + 3) / 7);           // 1970-01-01 var en torsdag → veckan börjar måndag
export const temaAv = (v) => TEMAN[((v % 3) + 3) % 3];
export const veckanSlut = (v) => (7 * (v + 1) - 3) * DYGN;
export const GRANS_TAVLING = [60, TIMME];
const ING_RE = /^[a-z]{2,14}$/;
const svar = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', ...CORS } });

export class TavlingLogik extends DemoLogik {
  async svara(req) {
    const vag = new URL(req.url).pathname;
    if (!vag.startsWith('/van/tavling/')) return super.svara(req);
    if (req.method === 'OPTIONS') return new Response(null, { headers: CORS });
    if (req.method !== 'POST') return svar({ ok: false, fel: 'post' }, 405);
    const ip = req.headers.get('cf-connecting-ip') || 'lokal';
    if (!this.tillat('ip:' + ip, [3000, TIMME])) return svar({ ok: false, fel: 'manga' }, 429);
    const kropp = await req.text();
    if (kropp.length > 4000) return svar({ ok: false, fel: 'stor' }, 413);
    let d; try { d = JSON.parse(kropp); } catch { return svar({ ok: false, fel: 'json' }, 400); }
    if (!d || typeof d !== 'object' || Array.isArray(d)) return svar({ ok: false, fel: 'json' }, 400);
    const jag = await this.auth(d);
    if (!jag) return svar({ ok: false, fel: 'nyckel' }, 403);
    const nu = this.nu(), v = veckaAv(nu), bas = { ok: true, vecka: v, tema: temaAv(v), slut: veckanSlut(v) };
    if (vag === '/van/tavling/skicka') {
      if (!this.tillat('tv:' + jag.kod, GRANS_TAVLING)) return svar({ ok: false, fel: 'manga' }, 429);
      const p = Math.round(Number(d.poang));
      if (!Number.isFinite(p) || p < 0 || p > 100) return svar({ ok: false, fel: 'poang' }, 400);
      const pz = d.pizza && typeof d.pizza === 'object' ? d.pizza : {};
      const ing = (Array.isArray(pz.ing) ? pz.ing : []).map(String).filter((x) => ING_RE.test(x)).slice(0, 8);
      const nyckel = `tv:${v}:${jag.kod}`, forra = await this.lager.get(nyckel);
      const nytt = !forra || p > forra.p;
      if (nytt) await this.lager.put(nyckel, { p, pz: rentNamn(pz.namn, '?', 16), ing, t: nu, n: jag.r.n });
      // två veckor gamla poäng rensas lite i taget
      const gamla = await this.lager.list({ prefix: `tv:${v - 2}:`, limit: 50 });
      if (gamla.size) await this.lager.delete([...gamla.keys()]);
      return svar({ ...bas, poang: nytt ? p : forra.p, nytt });
    }
    if (vag === '/van/tavling/lista') {
      const koder = [jag.kod, ...jag.r.v];
      const poster = await this.lager.get(koder.map((k) => `tv:${v}:${k}`));
      const lista = koder.map((k) => ({ k, r: poster.get(`tv:${v}:${k}`) })).filter((x) => x.r)
        .sort((a, b) => b.r.p - a.r.p || a.r.t - b.r.t)
        .map(({ k, r }) => ({ kod: k, namn: k === jag.kod ? jag.r.n : r.n, poang: r.p, pizza: r.pz, ing: r.ing, jag: k === jag.kod }));
      return svar({ ...bas, lista });
    }
    return svar({ ok: false, fel: 'adress' }, 404);
  }
}

// Durable Object-klassen (wrangler.toml: binding VANNER, class_name Vanner) – samma namn, så ingen migrering behövs
export class Vanner extends _Bas {
  constructor(state, env) { super(state, env); this.logik = new TavlingLogik(state.storage, env); }
}
