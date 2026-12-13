// En lagring i minnet med samma gränssnitt som Durable Objects lagring (det VanLogik använder): get(nyckel | [nycklar]),
// put(nyckel, värde | { nyckel: värde }), delete(nyckel | [nycklar]). Värdena kopieras in och ut (structuredClone) som
// i den riktiga. Bara för testerna (test-vanner.mjs): index.js importerar den inte. (Från Moon Dust.)
export function minneslager() {
  const m = new Map(), kopia = (v) => (v === undefined ? undefined : structuredClone(v));
  return {
    map: m,
    async get(k) { return Array.isArray(k) ? new Map(k.filter((x) => m.has(x)).map((x) => [x, kopia(m.get(x))])) : kopia(m.get(k)); },
    async put(k, v) { if (typeof k === 'string') m.set(k, kopia(v)); else for (const [a, b] of Object.entries(k)) m.set(a, kopia(b)); },
    async delete(k) { if (Array.isArray(k)) { let n = 0; for (const x of k) n += m.delete(x) ? 1 : 0; return n; } return m.delete(k); },
  };
}
