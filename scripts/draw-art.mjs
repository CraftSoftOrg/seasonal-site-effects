// Draws every picture of the package. Run `pnpm art` after a change and commit the result.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const OUT = join(import.meta.dirname, '../packages/core/src/occasions');
const n = (value) => String(Math.round(value * 10) / 10);
const polar = (angle, radius) => [Math.cos(angle) * radius, Math.sin(angle) * radius];

/** Seeded, so the same script always gives the same pictures. */
function random(seed) {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

/** `stretch` is for pictures that repeat: the browser changes their length a little to fit a whole number of them. */
function save(file, width, height, body, stretch = false) {
  const path = join(OUT, file);
  mkdirSync(join(path, '..'), { recursive: true });
  writeFileSync(
    path,
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"${stretch ? ' preserveAspectRatio="none"' : ''}>${body}</svg>\n`,
  );
}

const use = (id, x, y, turn = 0, scale = 1) =>
  `<use href="#${id}" transform="translate(${n(x)} ${n(y)}) rotate(${n(turn)}) scale(${Math.round(scale * 100) / 100})"/>`;

/** Marks a part that opens while the visitor reads (`packages/core/src/bloom.ts`). Marks must not contain each other. */
const opens = (part) => `<!--o-->${part}<!--/o-->`;

// ---- Tet: apricot (south) and peach (north) blossom ----

const APRICOT = { petal: '#ffcf2e', edge: '#eda90f', heart: '#c4511a', bud: '#e9b522' };
const PEACH = { petal: '#fba9c1', edge: '#ec6f97', heart: '#b8295b', bud: '#e0527f' };
const BARK = '#6d4631';

const petalPath = (r) =>
  `M0 0C${n(-r * 0.62)} ${n(-r * 0.3)} ${n(-r * 0.6)} ${n(-r * 0.98)} ${n(-r * 0.1)} ${n(-r)}Q0 ${n(-r * 0.86)} ${n(r * 0.1)} ${n(-r)}C${n(r * 0.6)} ${n(-r * 0.98)} ${n(r * 0.62)} ${n(-r * 0.3)} 0 0Z`;

function blossom(color, r) {
  const petals = [0, 72, 144, 216, 288].map((turn) => `<path d="${petalPath(r)}" transform="rotate(${turn})"/>`).join('');
  let stamens = '';
  let tips = '';
  for (let i = 0; i < 10; i += 1) {
    const [x, y] = polar((i / 10) * Math.PI * 2, r * (i % 2 ? 0.5 : 0.38));
    stamens += `M0 0L${n(x)} ${n(y)}`;
    tips += `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r * 0.06)}"/>`;
  }
  return (
    `<g fill="${color.petal}" stroke="${color.edge}" stroke-width="${n(r * 0.06)}">${petals}</g>` +
    `<path d="${stamens}" stroke="${color.heart}" stroke-width="${n(r * 0.05)}"/>` +
    `<g fill="${color.heart}">${tips}<circle r="${n(r * 0.14)}"/></g>`
  );
}

const petalSprite = (color) =>
  `<g transform="translate(32 60)"><path d="${petalPath(56)}" fill="${color.petal}" stroke="${color.edge}" stroke-width="2"/>` +
  `<path d="M0 -6Q-3 -28 0 -44" fill="none" stroke="${color.edge}" stroke-width="2" opacity=".6"/></g>`;

/** Grows a branch from a point, with twigs, blossoms, buds and young leaves. It stays inside `box`, so nothing is cut off. */
function branch({ seed, color, x, y, angle, length, width, bend, box }) {
  const next = random(seed);
  const bark = [];
  const flowers = [];
  const grow = (px, py, direction, reach, thickness, level) => {
    const steps = Math.max(3, Math.round(reach / 26));
    let [cx, cy, heading] = [px, py, direction];
    for (let i = 0; i < steps; i += 1) {
      heading += bend * (level ? 0.4 : 1) + (next() - 0.5) * 0.42;
      const inside = (turn) => {
        const [ex, ey] = polar(heading + turn, reach / steps);
        return cx + ex >= box[0] && cy + ey >= box[1] && cx + ex <= box[2] && cy + ey <= box[3];
      };
      const turn = [0, 0.35, -0.35, 0.7, -0.7, 1.1, -1.1].find(inside);
      if (turn === undefined) break;
      heading += turn;
      const [dx, dy] = polar(heading, reach / steps);
      const [mx, my] = [cx + dx * 0.5 + (next() - 0.5) * 5, cy + dy * 0.5 + (next() - 0.5) * 5];
      const w = thickness * (1 - (i / steps) * 0.75);
      bark.push(`<path d="M${n(cx)} ${n(cy)}Q${n(mx)} ${n(my)} ${n(cx + dx)} ${n(cy + dy)}" stroke-width="${n(Math.max(1.4, w))}"/>`);
      cx += dx;
      cy += dy;
      if (level < 2 && i > 0 && next() < (level ? 0.45 : 0.8)) {
        const turn = (next() < 0.5 ? -1 : 1) * (0.5 + next() * 0.5);
        grow(cx, cy, heading + turn, reach * (0.3 + next() * 0.18), w * 0.55, level + 1);
      }
      const chance = next();
      if (chance < 0.38) flowers.push(opens(use('f', cx + (next() - 0.5) * 8, cy + (next() - 0.5) * 8, next() * 72, 0.62 + next() * 0.42)));
      else if (chance < 0.7) flowers.push(use('b', cx, cy, (heading * 180) / Math.PI + 90 + (next() - 0.5) * 80, 0.8 + next() * 0.4));
      else flowers.push(use('l', cx, cy, (heading * 180) / Math.PI + 90 + (next() - 0.5) * 100, 0.7 + next() * 0.5));
    }
    const tip = use(level === 2 ? 'b' : 'f', cx, cy, next() * 72, 0.8);
    flowers.push(level === 2 ? tip : opens(tip));
  };
  grow(x, y, angle, length, width, 0);
  return (
    `<defs><g id="f">${blossom(color, 17)}</g>` +
    `<g id="b"><path d="M0 0L0 -5" stroke="#7a9a45" stroke-width="2"/><ellipse cy="-9" rx="4" ry="5.5" fill="${color.bud}"/></g>` +
    `<path id="l" d="M0 0Q-6 -9 0 -20Q6 -9 0 0Z" fill="#8bb04f"/></defs>` +
    `<g fill="none" stroke="${BARK}" stroke-linecap="round">${bark.join('')}</g>${flowers.join('')}`
  );
}

function fallenPetals() {
  const next = random(11);
  let body = `<defs><path id="a" d="${petalPath(13)}" fill="${APRICOT.petal}" stroke="${APRICOT.edge}" stroke-width=".8"/><path id="p" d="${petalPath(13)}" fill="${PEACH.petal}" stroke="${PEACH.edge}" stroke-width=".8"/><g id="f">${blossom(APRICOT, 11)}</g><g id="g">${blossom(PEACH, 11)}</g></defs>`;
  for (let i = 0; i < 64; i += 1) {
    const x = 14 + next() * 392;
    const y = 46 - next() ** 2 * 26;
    body += opens(use(next() < 0.5 ? 'a' : 'p', x, y, next() * 360, 0.6 + next() * 0.5));
  }
  for (const [x, id] of [[52, 'f'], [150, 'g'], [246, 'f'], [348, 'g']]) body += opens(use(id, x, 31 + next() * 4, next() * 72));
  return body;
}

save('tet/apricot-petal.svg', 64, 64, petalSprite(APRICOT));
save('tet/peach-petal.svg', 64, 64, petalSprite(PEACH));
save('tet/apricot-blossom.svg', 64, 64, `<g transform="translate(32 34)">${blossom(APRICOT, 29)}</g>`);
save('tet/apricot-branch.svg', 380, 170, branch({ seed: 5, color: APRICOT, x: -8, y: 24, angle: 0.3, length: 330, width: 11, bend: -0.03, box: [-20, -8, 360, 148] }));
save('tet/peach-branch.svg', 380, 170, branch({ seed: 23, color: PEACH, x: 388, y: 24, angle: Math.PI - 0.3, length: 330, width: 11, bend: 0.03, box: [20, -8, 400, 148] }));
save('tet/apricot-side.svg', 110, 420, branch({ seed: 8, color: APRICOT, x: 4, y: 428, angle: -1.25, length: 370, width: 10, bend: -0.02, box: [-8, 22, 88, 440] }));
save('tet/peach-side.svg', 110, 420, branch({ seed: 31, color: PEACH, x: 106, y: 428, angle: Math.PI + 1.25, length: 370, width: 10, bend: 0.02, box: [22, 22, 118, 440] }));
save('tet/fallen-petals.svg', 420, 46, fallenPetals(), true);

// ---- Mid-Autumn: star lanterns, silk lanterns, clouds ----

const starPoints = (outer, inner, points = 5) =>
  Array.from({ length: points * 2 }, (_, i) => polar((i / points) * Math.PI - Math.PI / 2, i % 2 ? inner : outer));
const polygon = (points) => `M${points.map(([x, y]) => `${n(x)} ${n(y)}`).join('L')}Z`;

const tassel = (y, color, length = 20) =>
  `<circle cy="${y}" r="2.6" fill="${color}"/><path d="M0 ${y}V${y + length}M-3 ${y + 2}L-4 ${y + length - 2}M3 ${y + 2}L4 ${y + length - 2}" stroke="${color}" stroke-width="1.6" stroke-linecap="round"/>`;

/** The five-pointed star lantern children carry, hanging from (0, 0). */
function starLantern(r) {
  const points = starPoints(r, r * 0.4);
  const facets = points
    .map((point, i) => `<path d="${polygon([[0, 0], point, points[(i + 1) % 10]])}" fill="${i % 2 ? '#d8202f' : '#f2453d'}"/>`)
    .join('');
  return (
    `<g transform="translate(0 ${n(r + 8)})"><path d="M0 ${n(-r - 8)}V${n(-r)}" stroke="#8a5a2b" stroke-width="1.5"/>` +
    `<circle r="${r}" fill="#ffe08a" fill-opacity=".55" stroke="#e79a1c" stroke-width="2.4"/>${facets}` +
    `<path d="${polygon(points)}" fill="none" stroke="#ffc93c" stroke-width="2" stroke-linejoin="round"/>` +
    `<circle r="${n(r * 0.17)}" fill="#ffd75e"/>${tassel(r + 3, '#e79a1c', 18)}</g>`
  );
}

/** A ribbed silk lantern hanging from (0, 0). */
function silkLantern(rx, ry, light, dark) {
  const ribs = [0.35, 0.72].map((k) => `<ellipse cy="${ry + 12}" rx="${n(rx * k)}" ry="${ry}"/>`).join('');
  const cap = (y) => `<rect x="${n(-rx * 0.42)}" y="${n(y)}" width="${n(rx * 0.84)}" height="5" rx="1.5" fill="#d9962a"/>`;
  return (
    `<path d="M0 0V9" stroke="#8a5a2b" stroke-width="1.5"/>` +
    `<ellipse cy="${ry + 12}" rx="${rx}" ry="${ry}" fill="${light}" stroke="${dark}" stroke-width="1.6"/>` +
    `<ellipse cy="${ry + 12}" rx="${n(rx * 0.5)}" ry="${n(ry * 0.8)}" fill="#fff3b8" opacity=".45"/>` +
    `<g fill="none" stroke="${dark}" stroke-width="1.2" opacity=".75">${ribs}</g>` +
    cap(9) + cap(ry * 2 + 10) + tassel(ry * 2 + 17, dark, 16)
  );
}

const RED = ['#ef4a3c', '#b3201f'];
const GOLD = ['#ffc23d', '#d4820f'];
const TEAL = ['#37b3a4', '#137567'];
const at = (x, y, body) => `<g transform="translate(${n(x)} ${n(y)})">${body}</g>`;
// The cord hangs in two arcs; its ends meet the next tile.
const cordY = (x) => 6 + 18 * Math.sin((((x % 220) + 220) % 220) / 220 * Math.PI);

save(
  'mid-autumn/lanterns.svg',
  440,
  130,
  `<path d="M0 6Q110 42 220 6Q330 42 440 6" fill="none" stroke="#8a5a2b" stroke-width="2"/>` +
    opens(at(44, cordY(44), silkLantern(15, 13, ...GOLD))) +
    opens(at(110, cordY(110), starLantern(30))) +
    opens(at(176, cordY(176), silkLantern(15, 13, ...TEAL))) +
    opens(at(264, cordY(264), silkLantern(15, 13, ...TEAL))) +
    opens(at(330, cordY(330), silkLantern(26, 22, ...RED))) +
    opens(at(396, cordY(396), silkLantern(15, 13, ...GOLD))),
  true,
);
save(
  'mid-autumn/lantern-string.svg',
  80,
  360,
  `<path d="M40 0V360" stroke="#8a5a2b" stroke-width="1.6"/>` +
    opens(at(40, 14, silkLantern(21, 18, ...RED))) +
    opens(at(40, 122, starLantern(26))) +
    opens(at(40, 242, silkLantern(21, 18, ...GOLD))),
  true,
);

function cloud(x, y, r, fill, line) {
  const spiral = (cx, cy, s) =>
    `M${n(cx + s)} ${n(cy)}A${n(s)} ${n(s)} 0 1 0 ${n(cx)} ${n(cy + s)}A${n(s * 0.62)} ${n(s * 0.62)} 0 1 0 ${n(cx - s * 0.45)} ${n(cy + s * 0.1)}`;
  return (
    `<path d="M${n(x - r * 2.6)} 66A${n(r)} ${n(r)} 0 0 1 ${n(x - r * 1.1)} ${n(y + r * 0.2)}A${n(r * 1.15)} ${n(r * 1.15)} 0 0 1 ${n(x + r * 1.1)} ${n(y + r * 0.2)}A${n(r)} ${n(r)} 0 0 1 ${n(x + r * 2.6)} 66Z" fill="${fill}" stroke="${line}" stroke-width="2"/>` +
    `<path d="${spiral(x, y + r * 0.2, r * 0.5)}${spiral(x - r * 1.5, y + r * 0.95, r * 0.36)}${spiral(x + r * 1.5, y + r * 0.95, r * 0.36)}" fill="none" stroke="${line}" stroke-width="2" stroke-linecap="round"/>`
  );
}
save(
  'mid-autumn/clouds.svg',
  360,
  64,
  cloud(90, 30, 20, '#bcd3ee', '#6f97c8') + cloud(270, 30, 20, '#bcd3ee', '#6f97c8') +
    cloud(180, 38, 17, '#ffe3a0', '#dba032') + cloud(0, 38, 17, '#ffe3a0', '#dba032') + cloud(360, 38, 17, '#ffe3a0', '#dba032'),
  true,
);

const glow = (id, color) =>
  `<defs><radialGradient id="${id}"><stop offset="0" stop-color="${color}" stop-opacity=".9"/><stop offset=".45" stop-color="${color}" stop-opacity=".35"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient></defs><circle cx="32" cy="32" r="32" fill="url(#${id})"/>`;
save(
  'mid-autumn/star.svg',
  64,
  64,
  glow('g', '#ffc94a') + `<g transform="translate(32 33)"><path d="${polygon(starPoints(21, 9))}" fill="#f7b51d" stroke="#f7b51d" stroke-width="4" stroke-linejoin="round"/></g>`,
);
save('mid-autumn/glow.svg', 64, 64, glow('g', '#f5a81c') + `<circle cx="32" cy="32" r="7" fill="#ffd873"/>`);

// ---- Christmas: snow, pine garland, string of lights ----

const PINE = ['#1f6b3e', '#2f8a50', '#175232'];
const LIGHTS = ['#e8433f', '#f6b92c', '#2f7fd6', '#3fae5a'];

/** Pine needles along a line. `point(t)` gives [x, y, heading]. */
function needles(seed, count, point, length) {
  const next = random(seed);
  return PINE.map((color, layer) => {
    let d = '';
    for (let i = 0; i < count; i += 1) {
      const [x, y, heading] = point((i + next()) / count);
      const side = i % 2 ? 1 : -1;
      const [dx, dy] = polar(heading + side * (0.45 + next() * 0.75), length * (0.65 + next() * 0.5));
      d += `M${n(x)} ${n(y)}l${n(dx)} ${n(dy)}`;
    }
    return `<path d="${d}" stroke="${color}" stroke-width="${layer === 1 ? 1.8 : 2.4}" stroke-linecap="round" fill="none"/>`;
  }).join('');
}

/** Draws the neighbouring tiles too, so what sticks out of one continues in the next. */
const joined = (body, dx, dy) =>
  `<defs><g id="t">${body}</g></defs><use href="#t"/><use href="#t" x="${dx}" y="${dy}"/><use href="#t" x="${-dx}" y="${-dy}"/>`;

const bulb = (x, y, turn, color) =>
  `<g transform="translate(${n(x)} ${n(y)}) rotate(${n(turn)})"><circle cy="12" r="12" fill="${color}" opacity=".22"/><rect x="-2.6" y="0" width="5.2" height="5" rx="1" fill="#3b4a40"/><path d="M-4.6 5C-7.5 12 -4 18.5 0 20.5C4 18.5 7.5 12 4.6 5Z" fill="${color}"/><path d="M-2 8.5Q-3.4 12 -1.8 15" fill="none" stroke="#fff" stroke-width="1.3" stroke-linecap="round" opacity=".8"/></g>`;

const berries = (x, y) =>
  `<g fill="#d3262f"><circle cx="${n(x - 4)}" cy="${n(y)}" r="4"/><circle cx="${n(x + 4)}" cy="${n(y - 1)}" r="4"/><circle cx="${n(x)}" cy="${n(y + 5)}" r="4"/></g>`;

const swag = (t) => {
  const x = t * 420;
  const local = (x % 210) / 210;
  return [x, 14 + 34 * Math.sin(local * Math.PI), Math.atan2(34 * Math.PI * Math.cos(local * Math.PI), 210)];
};
save(
  'christmas/garland.svg',
  420,
  104,
  joined(needles(3, 150, swag, 19), 420, 0) +
    [0.06, 0.15, 0.25, 0.35, 0.44, 0.56, 0.65, 0.75, 0.85, 0.94]
      .map((t, i) => opens(bulb(swag(t)[0], swag(t)[1] + 8, (i % 2 ? 1 : -1) * 8, LIGHTS[i % 4])))
      .join('') +
    opens(berries(210, 16)),
  true,
);
const column = (t) => [33 + 5 * Math.sin(t * Math.PI * 4), t * 380, Math.PI / 2 + 0.16 * Math.cos(t * Math.PI * 4)];
save(
  'christmas/garland-side.svg',
  66,
  380,
  joined(needles(7, 130, column, 19), 0, 380) +
    [0.1, 0.26, 0.42, 0.58, 0.74, 0.9]
      .map((t, i) => opens(bulb(column(t)[0] + (i % 2 ? 7 : -7), column(t)[1], i % 2 ? -28 : 28, LIGHTS[i % 4])))
      .join('') +
    opens(berries(33, 190)),
  true,
);

const pineTree = (x, y, size) =>
  `<g transform="translate(${x} ${y}) scale(${size})"><rect x="-2.5" y="-4" width="5" height="10" fill="#6d4631"/>` +
  [[0, 20], [-12, 16], [-23, 12]].map(([dy, w], i) => `<path d="M0 ${dy - 20}L${w} ${dy}Q0 ${dy + 5} ${-w} ${dy}Z" fill="${PINE[(i + 1) % 3]}"/><path d="M0 ${dy - 20}L${n(w * 0.45)} ${n(dy - 11)}Q0 ${dy - 9} ${n(-w * 0.45)} ${n(dy - 11)}Z" fill="#eef6fd"/>`).join('') +
  `</g>`;
save(
  'christmas/snow-bank.svg',
  480,
  70,
  pineTree(96, 48, 1) + pineTree(128, 54, 0.7) + pineTree(352, 50, 0.9) +
    `<path d="M0 46Q70 34 140 48T290 44Q390 34 480 46V70H0Z" fill="#c3daf0"/>` +
    `<path d="M0 56Q90 44 190 56T360 54Q430 48 480 56V70H0Z" fill="#e9f3fc"/>`,
  true,
);

const arm = `M0 0V-27M0 -12L-7 -19M0 -12L7 -19M0 -19L-5 -24M0 -19L5 -24`;
// Slightly blue, so snow is also visible on white pages.
save(
  'christmas/snowflake.svg',
  64,
  64,
  `<g transform="translate(32 32)" fill="none" stroke-linecap="round">` +
    [['#7fb0dd', 5], ['#d9ebfb', 2.6]]
      .map(([color, width]) => `<g stroke="${color}" stroke-width="${width}">${[0, 60, 120, 180, 240, 300].map((turn) => `<path d="${arm}" transform="rotate(${turn})"/>`).join('')}</g>`)
      .join('') +
    `</g>`,
);
save(
  'christmas/snowball.svg',
  64,
  64,
  `<defs><radialGradient id="g" cx=".4" cy=".35"><stop offset="0" stop-color="#fff"/><stop offset=".7" stop-color="#cfe4f7"/><stop offset="1" stop-color="#96bfe4"/></radialGradient></defs><circle cx="32" cy="32" r="26" fill="url(#g)"/>`,
);

// ---- Spring: weeping cherry blossom, paler than the Tet peach ----

const CHERRY = { petal: '#fcd3df', edge: '#e79bb3', heart: '#cf6a8c', bud: '#ea8fac' };
const SPRING_LEAF = '#9cc06a';
const cherryDefs =
  `<defs><g id="f">${blossom(CHERRY, 11)}</g><path id="b" d="M0 0Q-4 5 0 10Q4 5 0 0Z" fill="${CHERRY.bud}"/>` +
  `<path id="l" d="M0 0Q-4 -7 0 -15Q4 -7 0 0Z" fill="${SPRING_LEAF}"/></defs>`;

/** A thin twig hanging from (x, y), blossoms closer together near its end. */
function weepingTwig(next, x, y, length) {
  const lean = (next() - 0.5) * 26;
  const pointAt = (t) => [x + lean * t * t, y + length * t];
  const [ex, ey] = pointAt(1);
  let body = `<path d="M${n(x)} ${n(y)}Q${n(x)} ${n(y + length * 0.5)} ${n(ex)} ${n(ey)}" fill="none" stroke="#8a6352" stroke-width="1.5"/>`;
  for (let gone = 10 + next() * 8; gone < length; gone += 11 + next() * 8) {
    const [px, py] = pointAt(gone / length);
    const side = next() < 0.5 ? -1 : 1;
    if (next() < 0.28) body += use('l', px, py, side * (60 + next() * 60), 0.8);
    body += opens(use('f', px + side * next() * 6, py, next() * 72, 0.5 + next() * 0.4));
  }
  return body + use('b', ex, ey, 0, 0.9);
}

{
  const next = random(41);
  const lengths = [62, 92, 48, 78, 40, 86, 58, 98, 52, 74, 44, 82];
  const twigs = lengths.map((length, i) => weepingTwig(next, 18 + i * 35, 6 + 4 * Math.sin(i), length)).join('');
  const bough = `<path d="M-105 5Q-52 -1 0 5T105 5T210 5T315 5T420 5T525 5" fill="none" stroke="#7b5646" stroke-width="5"/>`;
  save('spring/weeping-cherry.svg', 420, 120, cherryDefs + bough + twigs, true);
}
{
  const next = random(17);
  let body = cherryDefs + `<path d="M35 0Q43 47 35 95T35 190T35 285T35 380" fill="none" stroke="#8a6352" stroke-width="2"/>`;
  for (let y = 8; y < 376; y += 15) {
    const side = (y / 15) % 2 < 1 ? -1 : 1;
    if (next() < 0.5) body += use('l', 36, y, side * (50 + next() * 50), 1.1);
    body += opens(use('f', 36 + side * (4 + next() * 13), y, next() * 72, 0.65 + next() * 0.5));
  }
  save('spring/cherry-strand.svg', 70, 380, body, true);
}
{
  const next = random(29);
  const blades = ['#7fae4e', '#9cc06a', '#6b9a42'].map((color) => {
    let d = '';
    for (let i = 0; i < 74; i += 1) {
      const x = next() * 420;
      const height = 12 + next() * 24;
      const lean = (next() - 0.5) * 14;
      d += `M${n(x - 1.6)} 56Q${n(x)} ${n(56 - height * 0.6)} ${n(x + lean)} ${n(56 - height)}Q${n(x + 1.6)} ${n(56 - height * 0.5)} ${n(x + 1.8)} 56Z`;
    }
    return `<path d="${d}" fill="${color}"/>`;
  });
  let flowers = '';
  for (let i = 0; i < 11; i += 1) {
    const [x, y] = [22 + i * 38 + (next() - 0.5) * 14, 16 + next() * 16];
    const daisy = [0, 60, 120, 180, 240, 300].map((turn) => `<ellipse cy="-4.6" rx="2.2" ry="4" transform="rotate(${turn})"/>`).join('');
    const color = ['#fff', '#fcd3df', '#ffe58a'][i % 3];
    flowers += opens(`<path d="M${n(x)} 56V${n(y)}" stroke="#6b9a42" stroke-width="1.4"/>${at(x, y, `<g fill="${color}" stroke="#c9a2b0" stroke-width=".6">${daisy}</g><circle r="2.3" fill="#f0b429"/>`)}`);
  }
  save('spring/meadow.svg', 420, 56, joined(blades.join(''), 420, 0) + flowers, true);
}
save('spring/cherry-petal.svg', 64, 64, petalSprite(CHERRY));
save('spring/cherry-blossom.svg', 64, 64, `<g transform="translate(32 34)">${blossom(CHERRY, 29)}</g>`);

// ---- Summer: sun, palm leaves, sea ----

const PALM = ['#2f9e6d', '#1f8058', '#53b98a'];

/** A palm leaf from (x, y): a midrib bending under its weight, with narrow leaflets on both sides. */
function palmLeaf(x, y, angle, length, droop, color) {
  const [dx, dy] = polar(angle, length);
  const pointAt = (t) => [x + dx * t, y + dy * t + droop * t * t];
  let leaflets = '';
  for (let t = 0.12; t <= 1; t += 0.045) {
    const [px, py] = pointAt(t);
    const heading = Math.atan2(dy + 2 * droop * t, dx);
    const reach = length * 0.34 * Math.sin(Math.PI * (0.18 + t * 0.74)) + 6;
    for (const side of [-1, 1]) {
      const [lx, ly] = polar(heading + side * (0.95 - t * 0.5), reach);
      const [wx, wy] = polar(heading, reach * 0.13);
      leaflets += `M${n(px)} ${n(py)}Q${n(px + lx * 0.5 + wx)} ${n(py + ly * 0.5 + wy)} ${n(px + lx)} ${n(py + ly + reach * 0.16)}Q${n(px + lx * 0.5 - wx)} ${n(py + ly * 0.5 - wy)} ${n(px)} ${n(py)}Z`;
    }
  }
  const [ex, ey] = pointAt(1);
  return opens(`<path d="${leaflets}" fill="${color}"/><path d="M${n(x)} ${n(y)}Q${n(x + dx * 0.5)} ${n(y + dy * 0.5)} ${n(ex)} ${n(ey)}" fill="none" stroke="#17694a" stroke-width="2"/>`);
}

{
  const rays = Array.from({ length: 9 }, (_, i) => {
    const angle = -0.1 + (i / 8) * 1.77;
    const [ax, ay] = polar(angle, 62);
    const [bx, by] = polar(angle, i % 2 ? 82 : 98);
    return opens(`<path d="M${n(ax)} ${n(ay)}L${n(bx)} ${n(by)}"/>`);
  }).join('');
  save(
    'summer/sun.svg',
    150,
    120,
    `<defs><radialGradient id="g" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="118"><stop offset=".4" stop-color="#ffd34d" stop-opacity=".5"/><stop offset="1" stop-color="#ffd34d" stop-opacity="0"/></radialGradient></defs>` +
      `<circle r="118" fill="url(#g)"/><circle r="50" fill="#ffc42e" stroke="#f3a712" stroke-width="3"/><g stroke="#f3a712" stroke-width="6" stroke-linecap="round">${rays}</g>`,
  );
}
save(
  'summer/palm-top.svg',
  300,
  130,
  palmLeaf(306, -4, Math.PI - 0.02, 236, 44, PALM[1]) + palmLeaf(306, -6, Math.PI - 0.42, 176, 22, PALM[0]) + palmLeaf(308, -2, Math.PI - 0.95, 118, 6, PALM[2]),
);
const palmSide =
  palmLeaf(-6, 344, -1.36, 268, 24, PALM[1]) + palmLeaf(-6, 344, -1.12, 176, 40, PALM[0]) + palmLeaf(-8, 344, -0.72, 104, 26, PALM[2]);
save('summer/palm-side-left.svg', 110, 340, palmSide);
save('summer/palm-side-right.svg', 110, 340, `<g transform="matrix(-1 0 0 1 110 0)">${palmSide}</g>`);
{
  // Whole waves, so the ends of a tile meet.
  const wave = (y, height, count) => {
    const step = 360 / count;
    let d = `M0 ${y}`;
    for (let i = 0; i < count; i += 1) d += `q${step / 4} ${-height} ${step / 2} 0t${step / 2} 0`;
    return `${d}V50H0Z`;
  };
  save(
    'summer/sea.svg',
    360,
    50,
    `<path d="${wave(16, 14, 3)}" fill="#a9dfee"/><path d="${wave(27, 12, 4)}" fill="#62bfdc"/><path d="${wave(38, 9, 3)}" fill="#2f9cc4"/>`,
    true,
  );
}
save('summer/sunlight.svg', 64, 64, glow('g', '#ffb921') + `<circle cx="32" cy="32" r="10" fill="#ffd45c"/>`);
{
  const petal = 'M0 2C-15 -3 -15 -24 -2 -28C9 -27 11 -9 0 2Z';
  save(
    'summer/frangipani.svg',
    64,
    64,
    `<defs><radialGradient id="g" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="28"><stop offset=".15" stop-color="#ffc21f"/><stop offset=".5" stop-color="#ffdf9a"/><stop offset="1" stop-color="#ff9d94"/></radialGradient></defs>` +
      `<g transform="translate(32 33)" fill="url(#g)" stroke="#e8736b" stroke-width="1.6">${[0, 72, 144, 216, 288].map((turn) => `<path d="${petal}" transform="rotate(${turn})"/>`).join('')}</g>`,
  );
}

// ---- Autumn: maple leaves ----

const MAPLE = { amber: ['#f2ab27', '#b9720e'], orange: ['#e8772e', '#a94a12'], crimson: ['#cc3b2b', '#8c1f1a'] };
const MAPLE_HALF = [[0, -30], [4.5, -21], [10, -23], [8, -10], [16, -17], [18, -12], [27, -13], [23, -5], [27, -1], [14, 8], [16, 13], [2, 10]];
function mapleLeaf([fill, line]) {
  const outline = [...MAPLE_HALF, ...MAPLE_HALF.slice(1).reverse().map(([x, y]) => [-x, y])];
  return (
    `<path d="M0 9Q1 18 -2 27" fill="none" stroke="${line}" stroke-width="2.2" stroke-linecap="round"/>` +
    `<path d="${polygon(outline)}" fill="${fill}" stroke="${line}" stroke-width="1.4" stroke-linejoin="round"/>` +
    `<path d="M0 10V-22M0 7L18 -9M0 7L-18 -9M0 8L11 8M0 8L-11 8" fill="none" stroke="${line}" stroke-width="1.1" opacity=".7"/>`
  );
}
for (const [name, colors] of Object.entries(MAPLE)) save(`autumn/maple-${name}.svg`, 64, 64, at(32, 33, mapleLeaf(colors)));

const mapleDefs = `<defs>${Object.entries(MAPLE).map(([name, colors]) => `<g id="${name}">${mapleLeaf(colors)}</g>`).join('')}</defs>`;
const pickMaple = (next) => Object.keys(MAPLE)[Math.floor(next() * 3)];
const VINE = '#7a4b2a';
{
  const next = random(13);
  const vineY = (x) => 12 + 16 * Math.sin(((x % 210) / 210) * Math.PI);
  let body = `<path d="M0 12Q105 44 210 12Q315 44 420 12" fill="none" stroke="${VINE}" stroke-width="3"/>`;
  for (let i = 0; i < 24; i += 1) {
    const x = (i + 0.2 + next() * 0.6) * 17.5;
    body += opens(use(pickMaple(next), x, vineY(x) + 6 + next() * 22, (next() - 0.5) * 130, 0.5 + next() * 0.42));
  }
  save('autumn/maple-garland.svg', 420, 96, mapleDefs + joined(body, 420, 0), true);
}
{
  const next = random(37);
  let body = `<path d="M35 0Q45 47 35 95T35 190T35 285T35 380" fill="none" stroke="${VINE}" stroke-width="2.6"/>`;
  for (let i = 0; i < 17; i += 1) {
    const side = i % 2 ? 1 : -1;
    body += opens(use(pickMaple(next), 35 + side * (5 + next() * 11), (i + 0.3 + next() * 0.4) * 22.3, side * (50 + next() * 80), 0.46 + next() * 0.32));
  }
  save('autumn/maple-strand.svg', 70, 380, mapleDefs + joined(body, 0, 380), true);
}
{
  const next = random(53);
  let body = '';
  for (let i = 0; i < 46; i += 1) {
    const row = i % 3;
    body += opens(use(pickMaple(next), next() * 420, 26 + row * 13 + next() * 8, next() * 360, 0.5 + next() * 0.4));
  }
  save('autumn/leaf-pile.svg', 420, 56, mapleDefs + joined(body, 420, 0), true);
}

// ---- Winter: snow, icicles, fir trees; nothing that belongs to Christmas ----

const ICE = { light: '#e3f1fb', mid: '#a9cfec', line: '#7eb0d6' };
const flakeOf = (path) =>
  [[ICE.line, 4.6], ['#eef7fd', 2.2]]
    .map(([color, width]) => `<g stroke="${color}" stroke-width="${width}" fill="none" stroke-linecap="round" stroke-linejoin="round">${[0, 60, 120, 180, 240, 300].map((turn) => `<path d="${path}" transform="rotate(${turn})"/>`).join('')}</g>`)
    .join('');
const CRYSTAL = 'M0 0V-28M0 -9L-8 -14V-21M0 -9L8 -14V-21';
const FLAKE = 'M0 0V-27M0 -27L-5 -21M0 -27L5 -21M0 -16L-7 -22M0 -16L7 -22M-5 -8.6L0 -11L5 -8.6';
save('winter/crystal.svg', 64, 64, at(32, 32, flakeOf(CRYSTAL)));
save('winter/flake.svg', 64, 64, at(32, 32, flakeOf(FLAKE)));
save(
  'winter/snow.svg',
  64,
  64,
  `<defs><radialGradient id="g"><stop offset="0" stop-color="#fff"/><stop offset=".55" stop-color="${ICE.light}"/><stop offset=".85" stop-color="${ICE.mid}"/><stop offset="1" stop-color="${ICE.mid}" stop-opacity="0"/></radialGradient></defs><circle cx="32" cy="32" r="28" fill="url(#g)"/>`,
);
{
  const next = random(61);
  let ice = '';
  const cap = 'q25 7 50 0t50 0'.repeat(4);
  for (let x = 12; x < 392; x += 15 + next() * 9) {
    const width = 5 + next() * 4;
    const length = 18 + next() ** 2 * 50;
    ice += opens(`<path d="M${n(x - width)} 12Q${n(x - width * 0.4)} ${n(14 + length * 0.5)} ${n(x)} ${n(14 + length)}Q${n(x + width * 0.4)} ${n(14 + length * 0.5)} ${n(x + width)} 12Z" fill="url(#g)" stroke="${ICE.line}" stroke-width="1"/><path d="M${n(x - width * 0.3)} 18L${n(x - 0.6)} ${n(12 + length * 0.7)}" stroke="#fff" stroke-width="1.4" stroke-linecap="round"/>`);
  }
  save(
    'winter/icicles.svg',
    400,
    86,
    `<defs><linearGradient id="g" x2="0" y2="1"><stop offset="0" stop-color="${ICE.light}"/><stop offset="1" stop-color="${ICE.mid}"/></linearGradient></defs>${ice}` +
      `<path d="M0 0V15${cap}V0Z" fill="#f1f8fd"/><path d="M0 15${cap}" fill="none" stroke="${ICE.mid}" stroke-width="1.6"/>`,
    true,
  );
}
save(
  'winter/flake-string.svg',
  64,
  360,
  `<path d="M32 0V360" stroke="${ICE.line}" stroke-width="1.4"/>` +
    [[46, CRYSTAL, 0.86], [112, FLAKE, 0.52], [178, FLAKE, 0.9], [244, CRYSTAL, 0.5], [308, CRYSTAL, 0.7]]
      .map(([y, path, scale]) => opens(`<g transform="translate(32 ${y}) scale(${scale})">${flakeOf(path)}</g>`))
      .join(''),
  true,
);
{
  const fir = (x, y, size, shade) =>
    opens(`<g transform="translate(${x} ${y}) scale(${size})"><rect x="-2" y="-3" width="4" height="9" fill="#6b5a50"/>` +
    [[0, 17], [-11, 13.5], [-21, 10]].map(([dy, w]) => `<path d="M0 ${dy - 18}L${w} ${dy}H${-w}Z" fill="${shade}"/><path d="M0 ${dy - 18}L${n(w * 0.5)} ${dy - 9}L${n(w * 0.15)} ${dy - 11}L${n(-w * 0.2)} ${dy - 8}L${n(-w * 0.5)} ${dy - 9}Z" fill="#f4fafe"/>`).join('') +
    `</g>`);
  const far = [[24, 0.8], [58, 1.05], [92, 0.75], [206, 0.85], [238, 1.1], [270, 0.8], [392, 0.95], [424, 0.75], [456, 1]];
  const near = [[142, 1.35], [176, 1], [322, 1.4], [354, 1.05]];
  save(
    'winter/snowy-forest.svg',
    480,
    84,
    far.map(([x, size]) => fir(x, 54, size, '#8fb3c4')).join('') +
      `<path d="M0 56Q60 46 120 54T240 54T360 54T480 56V84H0Z" fill="#cfe3f2"/>` +
      near.map(([x, size]) => fir(x, 64, size, '#5d8da3')).join('') +
      `<path d="M0 68Q80 58 160 66T320 66T480 68V84H0Z" fill="#eef6fc"/>`,
    true,
  );
}
