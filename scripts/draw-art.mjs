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
      if (chance < 0.38) flowers.push(use('f', cx + (next() - 0.5) * 8, cy + (next() - 0.5) * 8, next() * 72, 0.62 + next() * 0.42));
      else if (chance < 0.7) flowers.push(use('b', cx, cy, (heading * 180) / Math.PI + 90 + (next() - 0.5) * 80, 0.8 + next() * 0.4));
      else flowers.push(use('l', cx, cy, (heading * 180) / Math.PI + 90 + (next() - 0.5) * 100, 0.7 + next() * 0.5));
    }
    flowers.push(use(level === 2 ? 'b' : 'f', cx, cy, next() * 72, 0.8));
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
    body += use(next() < 0.5 ? 'a' : 'p', x, y, next() * 360, 0.6 + next() * 0.5);
  }
  for (const [x, id] of [[52, 'f'], [150, 'g'], [246, 'f'], [348, 'g']]) body += use(id, x, 31 + next() * 4, next() * 72);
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
    at(44, cordY(44), silkLantern(15, 13, ...GOLD)) +
    at(110, cordY(110), starLantern(30)) +
    at(176, cordY(176), silkLantern(15, 13, ...TEAL)) +
    at(264, cordY(264), silkLantern(15, 13, ...TEAL)) +
    at(330, cordY(330), silkLantern(26, 22, ...RED)) +
    at(396, cordY(396), silkLantern(15, 13, ...GOLD)),
  true,
);
save(
  'mid-autumn/lantern-string.svg',
  80,
  360,
  `<path d="M40 0V360" stroke="#8a5a2b" stroke-width="1.6"/>` +
    at(40, 14, silkLantern(21, 18, ...RED)) +
    at(40, 122, starLantern(26)) +
    at(40, 242, silkLantern(21, 18, ...GOLD)),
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
      .map((t, i) => bulb(swag(t)[0], swag(t)[1] + 8, (i % 2 ? 1 : -1) * 8, LIGHTS[i % 4]))
      .join('') +
    berries(210, 16),
  true,
);
const column = (t) => [33 + 5 * Math.sin(t * Math.PI * 4), t * 380, Math.PI / 2 + 0.16 * Math.cos(t * Math.PI * 4)];
save(
  'christmas/garland-side.svg',
  66,
  380,
  joined(needles(7, 130, column, 19), 0, 380) +
    [0.1, 0.26, 0.42, 0.58, 0.74, 0.9]
      .map((t, i) => bulb(column(t)[0] + (i % 2 ? 7 : -7), column(t)[1], i % 2 ? -28 : 28, LIGHTS[i % 4]))
      .join('') +
    berries(33, 190),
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
