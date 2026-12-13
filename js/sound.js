// Små syntljud via WebAudio – platshållare tills den lokala AI:n gör riktiga ljud
// (ugnsluckan, degen mot bänken, kassaapparaten, gäster som pratar).
let ac = null, master = null, muted = false;
// ljud av/på (knappen på startskärmen) – sparas i telefonen
const LJUD_KEY = 'pixelpizza.ljud';
try { muted = localStorage.getItem(LJUD_KEY) === 'av'; } catch { /* ingen lagring */ }
export function unlockAudio() {
  try {
    if (!ac) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ac = new AC();
      master = ac.createGain(); master.gain.value = 0.32; master.connect(ac.destination);
    }
    if (ac.state === 'suspended') ac.resume();
  } catch { /* inget ljud */ }
}
export function setMuted(m) { muted = !!m; try { localStorage.setItem(LJUD_KEY, muted ? 'av' : 'pa'); } catch { /* ingen lagring */ } }
export const isMuted = () => muted;
function tone(f0, f1, dur, type = 'square', vol = 0.5, delay = 0) {
  if (!ac || muted) return;
  const t0 = ac.currentTime + delay, o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t0);
  if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t0 + dur);
  g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g); g.connect(master); o.start(t0); o.stop(t0 + dur + 0.02);
}
function noise(dur, vol = 0.3, hp = 800, delay = 0) {
  if (!ac || muted) return;
  const t0 = ac.currentTime + delay, n = Math.floor(ac.sampleRate * dur), buf = ac.createBuffer(1, n, ac.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = buf; f.type = 'highpass'; f.frequency.value = hp; g.gain.value = vol;
  s.connect(f); f.connect(g); g.connect(master); s.start(t0);
}
const SOUNDS = {
  click: () => tone(660, 520, 0.05, 'square', 0.25),
  tap: () => tone(880, 880, 0.03, 'square', 0.18),
  dough: () => { noise(0.09, 0.35, 200); tone(140, 90, 0.08, 'sine', 0.5); },
  sprinkle: () => noise(0.12, 0.18, 2500),
  slide: () => { noise(0.18, 0.22, 600); tone(220, 180, 0.12, 'triangle', 0.25); },
  ok: () => { tone(880, 880, 0.07, 'square', 0.25); tone(1320, 1320, 0.1, 'square', 0.25, 0.07); },
  miss: () => tone(330, 150, 0.25, 'sawtooth', 0.22),
  fel: () => { tone(220, 200, 0.12, 'square', 0.3); tone(170, 150, 0.16, 'square', 0.3, 0.1); },
  coin: () => { tone(988, 988, 0.06, 'square', 0.25); tone(1319, 1319, 0.14, 'square', 0.25, 0.06); noise(0.05, 0.1, 5000, 0.02); },
  box: () => { noise(0.06, 0.25, 1500); tone(300, 260, 0.06, 'triangle', 0.3); },
  bell: () => { tone(1760, 1700, 0.35, 'sine', 0.35); tone(2640, 2600, 0.25, 'sine', 0.12); },
  door: () => { tone(1200, 1200, 0.12, 'triangle', 0.2); tone(900, 900, 0.18, 'triangle', 0.2, 0.1); },
  buzz: () => tone(120, 118, 0.12, 'sawtooth', 0.05),
  buy: () => { tone(523, 523, 0.05, 'square', 0.22); tone(784, 784, 0.08, 'square', 0.22, 0.05); },
  fanfare: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, f, 0.16, 'square', 0.25, i * 0.12)),
  chalk: () => noise(0.06, 0.15, 3000),
};
export function play(name) { try { SOUNDS[name]?.(); } catch { /* inget ljud */ } }
