// GATAN (startskärmen, 0.2.1): kvällsgatan snett uppifrån som i Pixelcity. Hålet i väggen är en lucka i en
// tegelfasad mellan en stängd kiosk och en tvättomat, med en pyttliten uteservering (två bistrobord) på
// trottoaren. Folk går förbi, ställer sig i kö vid luckan, får en kartong och går, eller sätter sig och äter.
// Bilar kör förbi på gatan. Bakgrunden målas en gång (Pix → canvas, cachas); allt som rör sig ritas per bildruta
// och sorteras på fötternas y, så att den som står längre fram skymmer den bakom.
import { boxSprite, tablePlate } from '../pizza-art.js';
import { paintStreet, paintLedge, paintTable, paintChair, paintLamp, paintBoard, paintCar, CAR_COL, drawOlive, drawLantern, drawNeon, drawJul, drawLada } from './gata-konst.js';
import { owns } from '../kop.js';
import { drawPerson, makeLook } from '../core/people.js';
import { WALK_SEQ } from '../walker.js';

const W = 384, H = 216;
export const ROOF0 = 12, CORN = 40, BAND = 80, GF = 84, WALL = 128, CURB = 160, ROAD0 = 162, ROAD1 = 196;
export const HATCH = { x0: 160, x1: 204, y0: 96, y1: 116 };
const LEDGE = 116;                       // luckans hylla (överkanten)
const BAKER = { x: 182, y: 132 };        // bagaren står inne i hålet, syns från midjan och upp
const QUEUE = [[182, 137], [167, 139], [153, 139], [139, 139], [125, 139], [111, 139]];
const LANES = [154, 157];                // trottoarens gångfiler (fötterna)
export const TABLES = [{ x: 248, y: 146 }, { x: 290, y: 146 }];
export const POLE = 322;                       // stolpen i blomlådan som håller ljusslingan
export const LAMP = { x: 356, y: 159 };
const BOARD = { x: 140, y: 150 };        // trottoarpratare

// ---------- livet på gatan ----------
const PIZZAS = [
  { sauce: 'tomat', cheese: 'mozzarella', tops: ['salami'], st: 3 },
  { sauce: 'tomat', cheese: 'mozzarella', tops: ['skinka', 'ananas'], st: 3 },
  { sauce: 'tomat', cheese: 'mozzarella', tops: ['champinjoner', 'paprika', 'lok'], st: 3 },
  { sauce: 'tomat', cheese: 'mozzarella', tops: ['kebab', 'lok'], st: 3 },
  { sauce: 'tomat', cheese: 'mozzarella', tops: [], st: 3 },
];
const LIGHTS = (() => {   // ljusslingan från dörren till stolpen
  const pts = [], a = [212, 92], b = [POLE, 98];
  for (let i = 0; i <= 14; i++) { const t = i / 14; pts.push([Math.round(a[0] + (b[0] - a[0]) * t), Math.round(a[1] + (b[1] - a[1]) * t + Math.sin(t * Math.PI) * 9)]); }
  return pts;
})();
const rnd = (a, b) => a + Math.random() * (b - a);
const dirOf = (dx, dy) => (Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'));

// inredningen (s6, 0.7.4): inred() → lista med köpta id ('vaxter', 'lampor', 'bord', 'skylt'), ritas på gatan
const EXTRA_TABLE = { x: 108, y: 148 };

export function makeStreet(bakerLook, inred = () => []) {
  let tm = 0, seq = 0, spawnT = 0.3, carT = rnd(2, 5), serveT = 0, serving = null;
  const peds = [], cars = [], queue = [];
  const seats = TABLES.flatMap((t) => [-1, 1].map((side) => ({ t, side, x: t.x + side * 7, y: t.y - 6, ax: t.x + side * 21, dir: 'down', who: null })));

  function add(p) { p.id = seq++; p.look = p.look || makeLook(); p.speed = p.speed || rnd(22, 30); peds.push(p); return p; }
  function exitPath(p, x, y) {
    const lane = LANES[(Math.random() * 2) | 0], toRight = Math.random() < 0.5;
    if (Math.random() < 0.2) return [[x, lane], [x + rnd(-30, 30), H + 44]];   // korsar gatan och försvinner nedåt
    return [[x, lane], [toRight ? W + 16 : -16, lane]];
  }
  function spawn(first) {
    const r = Math.random(), fromLeft = Math.random() < 0.5, lane = LANES[(Math.random() * 2) | 0];
    const sx = first ? rnd(20, 360) : fromLeft ? -14 : W + 14;
    if (r < 0.5 && queue.length < QUEUE.length) {         // vill ha pizza
      const p = add({ x: sx, y: lane, state: 'toq', path: [] });
      if (Math.random() < 0.25 && !first) { p.x = rnd(60, 300); p.y = H + 44; }   // kommer över gatan
      queue.push(p);
      return;
    }
    add({ x: sx, y: lane, state: 'pass', path: [[fromLeft ? W + 16 : -16, lane]] });
  }
  for (let i = 0; i < 4; i++) spawn(true);
  // en gäst sitter redan och äter när skärmen öppnas
  { const s = seats[1]; const p = add({ x: s.x, y: s.y, state: 'eat', eatT: 9, seat: s, pz: PIZZAS[0], dir: s.dir }); s.who = p; }

  function step(p, dt) {
    if (!p.path.length) return true;
    const [tx, ty] = p.path[0], dx = tx - p.x, dy = ty - p.y, d = Math.hypot(dx, dy), sp = p.speed * dt;
    if (d <= sp) { p.x = tx; p.y = ty; p.path.shift(); return !p.path.length; }
    p.x += dx / d * sp; p.y += dy / d * sp; p.dir = dirOf(dx, dy); p.moving = true;
    return false;
  }

  function update(dt) {
    tm += dt;
    spawnT -= dt;
    if (spawnT <= 0) { spawn(false); spawnT = rnd(1.4, 3.2); }
    carT -= dt;
    if (carT <= 0) {
      const right = Math.random() < 0.5;
      cars.push({ ci: (Math.random() * CAR_COL.length) | 0, right, x: right ? -50 : W + 50, y: right ? 193 : 177, v: rnd(48, 70) });
      carT = rnd(5, 11);
    }
    for (const c of cars) c.x += (c.right ? 1 : -1) * c.v * dt;
    for (let i = cars.length - 1; i >= 0; i--) if (cars[i].x < -60 || cars[i].x > W + 60) cars.splice(i, 1);

    // kön: var och en går mot sin plats, den första beställer
    queue.forEach((p, i) => {
      const [qx, qy] = QUEUE[i];
      if (p.state === 'toq' || p.state === 'q') {
        if (Math.abs(p.x - qx) > 0.5 || Math.abs(p.y - qy) > 0.5) {
          // från gatan: gå först upp till trottoaren, sedan till platsen
          // från gatan: först upp på trottoaren; längs trottoaren i gångfilen, sist in till platsen
          if (p.y > CURB + 2) p.path = [[p.x, LANES[1]]];
          else if (Math.abs(p.x - qx) > 4 && Math.abs(p.y - qy) > 3) p.path = [[qx, p.y]];
          else p.path = [[qx, qy]];
          step(p, dt);
        } else { p.state = 'q'; p.dir = i === 0 ? 'up' : 'right'; p.moving = false; }
      }
    });
    const front = queue[0];
    if (front && front.state === 'q' && !serving) { serving = front; serveT = 0; front.state = 'order'; front.dir = 'up'; }
    if (serving) {
      serveT += dt;
      if (serveT > 3.6) {
        const p = serving; serving = null; queue.shift();
        p.pz = PIZZAS[(Math.random() * PIZZAS.length) | 0];
        const free = seats.filter((s) => !s.who);
        if (free.length && Math.random() < 0.55) {
          const s = free[(Math.random() * free.length) | 0]; s.who = p; p.seat = s; p.state = 'toseat';
          p.path = [[s.ax, LANES[0]], [s.ax, s.y], [s.x, s.y]];
        } else { p.state = 'leave'; p.box = (Math.random() * 9 | 0) + 1; p.path = exitPath(p, p.x, p.y); }
      }
    }
    for (const p of peds) {
      p.moving = false;
      if (p.state === 'pass' || p.state === 'leave') { if (step(p, dt)) p.gone = true; }
      else if (p.state === 'toseat') { if (step(p, dt)) { p.state = 'eat'; p.eatT = rnd(8, 14); p.dir = p.seat.dir; } }
      else if (p.state === 'eat') {
        p.eatT -= dt;
        if (p.eatT <= 0) {
          const s = p.seat; s.who = null; p.seat = null; p.state = 'leave';
          p.path = [[s.ax, s.y], ...exitPath(p, s.ax, LANES[0])];
        }
      }
    }
    for (let i = peds.length - 1; i >= 0; i--) if (peds[i].gone) peds.splice(i, 1);
  }

  function draw(ctx) {
    ctx.drawImage(paintStreet(), 0, 0);
    // bagaren i luckan: vänder sig mot ugnen, kommer tillbaka med kartongen
    const turned = serving && serveT > 0.5 && serveT < 2.0;
    const withBox = serving && serveT >= 2.0;
    ctx.save(); ctx.beginPath(); ctx.rect(HATCH.x0, HATCH.y0, HATCH.x1 - HATCH.x0, HATCH.y1 - HATCH.y0); ctx.clip();
    const bx = BAKER.x + (turned ? 6 : 0);
    drawPerson(ctx, bx, BAKER.y, bakerLook, turned ? 'up' : 'down', withBox ? 9 : Math.sin(tm * 2) > 0.94 ? 4 : 0);
    ctx.restore();
    ctx.drawImage(paintLedge(), HATCH.x0 - 4, LEDGE);
    if (withBox && serveT > 2.3) { const sp = boxSprite('P'); ctx.drawImage(sp, BAKER.x - (sp.width >> 1), LEDGE - sp.height + 1); }
    // ljusslingan (blinkar lite)
    ctx.fillStyle = '#3a2838';
    for (let i = 0; i < LIGHTS.length - 1; i++) { const [ax, ay] = LIGHTS[i], [bx2, by] = LIGHTS[i + 1]; for (let k = 0; k < 6; k++) ctx.fillRect(Math.round(ax + (bx2 - ax) * k / 6), Math.round(ay + (by - ay) * k / 6), 1, 1); }
    LIGHTS.forEach(([lx, ly], i) => {
      const on = Math.sin(tm * 3 + i * 1.7) > -0.8;
      ctx.fillStyle = on ? ['#ffe490', '#ffb078', '#fffbe0'][i % 3] : '#8a6a4a'; ctx.fillRect(lx, ly + 1, 2, 2);
      if (on) { ctx.fillStyle = 'rgba(255,220,140,.22)'; ctx.fillRect(lx - 1, ly, 4, 4); }
    });

    const list = [];
    const own = inred() || [];
    if (owns('vinter')) drawJul(ctx, tm);
    if (own.includes('skylt')) drawNeon(ctx, 208, 58, tm);
    if (own.includes('lampor')) { drawLantern(ctx, 154, 92, Math.sin(tm * 2.1) > -0.95); drawLantern(ctx, 210, 92, Math.sin(tm * 1.7 + 1) > -0.95); }
    if (own.includes('vaxter')) for (const ox of [232, 338]) list.push({ fy: 156, draw: () => drawOlive(ctx, ox, 156) });
    if (own.includes('bord')) {
      for (const side of [-1, 1]) list.push({ fy: EXTRA_TABLE.y - 6.5, draw: () => ctx.drawImage(paintChair(), EXTRA_TABLE.x + side * 7 - 7, EXTRA_TABLE.y - 26) });
      list.push({ fy: EXTRA_TABLE.y, draw: () => ctx.drawImage(paintTable(), EXTRA_TABLE.x - 15, EXTRA_TABLE.y - 17) });
    }
    list.push({ fy: LAMP.y, draw: () => ctx.drawImage(paintLamp(), LAMP.x - 9, LAMP.y - 99) });
    list.push({ fy: BOARD.y, draw: () => ctx.drawImage(paintBoard(), BOARD.x - 9, BOARD.y - 21) });
    // stolpen som håller slingan, och blomlådorna
    for (const px of [214, POLE]) list.push({ fy: 158, draw: () => drawLada(ctx, px) });
    for (const s of seats) list.push({ fy: s.y - 0.5, draw: () => ctx.drawImage(paintChair(), s.x - 7, s.y - 20) });
    for (const t of TABLES) list.push({ fy: t.y, draw: () => {
      ctx.drawImage(paintTable(), t.x - 15, t.y - 17);
      for (const s of seats) if (s.t === t && s.who && s.who.state === 'eat') {
        const sp = tablePlate(s.who.pz, s.who.eatT < 3);
        ctx.drawImage(sp, s.x - (sp.width >> 1), t.y - 19);
      }
    } });
    for (const c of cars) list.push({ fy: c.y + 4, draw: () => {
      const sp = paintCar(c.ci, c.right), x = Math.round(c.x) - 23;
      ctx.fillStyle = 'rgba(44,26,32,.32)'; ctx.fillRect(x + 2, c.y - 2, 42, 4);
      ctx.drawImage(sp, x, c.y - 22);
    } });
    for (const p of peds) list.push({ fy: p.y, draw: () => {
      const seated = p.state === 'eat';
      const carry = !!p.box && p.state === 'leave';
      const ph = tm * 8.5 + p.id * 0.37;
      const frame = seated ? (Math.sin(tm * 1.3 + p.id) > -0.2 ? 6 : 5) : carry ? (p.moving ? [7, 9, 8, 9][Math.floor(ph) % 4] : 9) : p.moving ? WALK_SEQ[Math.floor(ph) % 4] : (Math.sin(tm * 1.7 + p.id) > 0.93 ? 4 : 0);
      const box = carry && (() => { const sp = boxSprite(p.box); ctx.drawImage(sp, Math.round(p.x) - (sp.width >> 1) + (p.dir === 'right' ? 6 : p.dir === 'left' ? -6 : 0), Math.round(p.y) - 12 - (sp.height - 1)); });
      if (box && p.dir === 'up') box();
      drawPerson(ctx, p.x, p.y, p.look, p.dir || 'down', frame);
      if (box && p.dir !== 'up') box();
    } });
    list.sort((a, b) => a.fy - b.fy).forEach((d) => d.draw());
  }
  return { update, draw, _debug: { peds, queue, seats, cars } };
}
