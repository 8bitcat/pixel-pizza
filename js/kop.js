// Köpen i appen: vilka produkter som finns och vad som är köpt.
// Det köpta sparas för sig (pixelpizza.kop), inte i sparfilen, så att «Börja om» aldrig tar bort ett köp.
// Kassapåsarna och startpaketets kassa går till den pågående sparfilen (eller nästa nya spel, om ingen finns).
// Inget köp låser progressionen och inget bryter regeln «Hålet i väggen är solo» (ingen personal säljs).
export const KOP_KEY = 'pixelpizza.kop';

// usd = reservpriset som visas tills StoreKit har svarat (StoreKit visar spelarens egen valuta)
export const PRODUCTS = {
  starter: { once: true, usd: '$1.99', cash: 1500, name: 'Startpaketet', desc: '1 500 kr i kassan och en guldspade' },
  gourmet: { once: true, usd: '$2.99', name: 'Gourmetpålägg', desc: 'Tryffel, nduja, ruccola och fikon i designern' },
  menu: { once: true, usd: '$1.99', name: 'Fler menyplatser', desc: '+2 pizzor på menyn i varje lokal' },
  // ny: true = visas i appen först när App Store har svarat med produkten (köpet kan vara under granskning)
  guldugn: { once: true, ny: true, usd: '$2.99', name: 'Guldugnen', desc: 'Gräddar 30 % fortare och ger 2 s extra innan det bränns' },
  vinter: { once: true, ny: true, usd: '$1.99', name: 'Säsongspizzor', desc: 'Julskinka, saffran och lingon + en julskylt på gatan' },
  kassa1: { usd: '$1.99', cash: 1000, name: 'Liten kassapåse', desc: '1 000 kr i kassan' },
  kassa2: { usd: '$3.99', cash: 2500, name: 'Kassapåse', desc: '2 500 kr i kassan' },
  kassa3: { usd: '$9.99', cash: 8000, name: 'Kassaskåpet', desc: '8 000 kr i kassan' },
};
export const ORDER = ['starter', 'gourmet', 'menu', 'guldugn', 'vinter', 'kassa1', 'kassa2', 'kassa3'];

function read() {
  try { const k = JSON.parse(localStorage.getItem(KOP_KEY) || '{}'); return { own: k.own || {}, tx: k.tx || [], cash: k.cash || 0, erbjud: k.erbjud || 0 }; } catch { return { own: {}, tx: [], cash: 0, erbjud: 0 }; }
}
export const kop = read();
export function persistKop() { try { localStorage.setItem(KOP_KEY, JSON.stringify(kop)); } catch { /* ingen lagring */ } }
export const owns = (k) => !!kop.own[k];

// STARTPAKETET SOM ERBJUDANDE (p3, 0.7.9): visas en gång på kvällsresultatet efter första dagen med vinst (från dag 2)
// och finns sedan i 48 timmar. Efter det försvinner det ur butiken (nedräkningen är sann). Priset är oförändrat.
// Tiden sparas med köpen (pixelpizza.kop), så att «Börja om» inte visar erbjudandet igen.
export const ERBJUD_MS = 48 * 3600e3;
export const erbjudKvar = (nu = Date.now()) => (kop.erbjud ? Math.max(0, kop.erbjud + ERBJUD_MS - nu) : null);
export const erbjudAktivt = () => !owns('starter') && (erbjudKvar() || 0) > 0;
export const starterSynlig = () => owns('starter') || erbjudKvar() === null || erbjudKvar() > 0;
export function startaErbjud(nu = Date.now()) { if (!kop.erbjud) { kop.erbjud = nu; persistKop(); } }
export const klocka = (ms) => { const s = Math.ceil(ms / 1000), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60; return `${h}:${String(m).padStart(2, '0')}:${String(x).padStart(2, '0')}`; };

// main.js kopplar in den pågående sparfilen
let getSave = () => null, saveNow = () => {};
export function bindSave(get, persist) { getSave = get; saveNow = persist; }

// kassa som köptes utan sparfil läggs i nästa nya spel
export function claimPendingCash(s) {
  if (!s || !kop.cash) return;
  s.cash += kop.cash; kop.cash = 0; persistKop();
}

// ger köpet; → true om något nytt gavs
export function grantProduct(k) {
  const p = PRODUCTS[k];
  if (!p) return false;
  if (p.once && kop.own[k]) return false;
  if (p.once) kop.own[k] = true;
  if (p.cash) {
    const s = getSave();
    if (s) { s.cash += p.cash; saveNow(); } else kop.cash += p.cash;
  }
  persistKop();
  return true;
}
