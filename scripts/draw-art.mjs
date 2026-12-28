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

// ---- Shared by the seasons: limbs that grow, and shapes with a light and a dark side ----

/** Points along a bending line: [x, y, heading, width]. It ends early at `floor`, so nothing is cut off. */
function limb(next, x, y, angle, length, bend, width, floor) {
  const steps = Math.max(4, Math.round(length / 9));
  const points = [[x, y, angle, width]];
  let heading = angle;
  for (let i = 1; i <= steps; i += 1) {
    // Wavers, but always comes back to its own curve.
    heading += (angle + (bend * i) / steps - heading) * 0.35 + (next() - 0.5) * 0.24;
    const [dx, dy] = polar(heading, length / steps);
    x += dx;
    y += dy;
    if (y > floor) break;
    points.push([x, y, heading, width * (1 - (i / steps) * 0.85)]);
  }
  return points;
}

/** The outline of a limb, thinner towards its end. `lift` moves it up, for the snow on top. */
function limbPath(points, grow = 1, lift = 0) {
  const side = (sign) =>
    points.map(([x, y, heading, width]) => {
      const [dx, dy] = polar(heading + (sign * Math.PI) / 2, Math.max(0.6, (width * grow) / 2));
      return `${n(x + dx)} ${n(y + dy - width * lift)}`;
    });
  return `M${side(1).join('L')}L${side(-1).reverse().join('L')}Z`;
}

const gradient = (id, stops, line = 'x2="0" y2="1"') =>
  `<linearGradient id="${id}" ${line}>${stops.map(([at, color, alpha]) => `<stop offset="${at}" stop-color="${color}"${alpha === undefined ? '' : ` stop-opacity="${alpha}"`}/>`).join('')}</linearGradient>`;
const radial = (id, r, stops) =>
  `<radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="${r}">${stops.map(([at, color, alpha]) => `<stop offset="${at}" stop-color="${color}"${alpha === undefined ? '' : ` stop-opacity="${alpha}"`}/>`).join('')}</radialGradient>`;
const mirrored = (width, body) => `<g transform="matrix(-1 0 0 1 ${width} 0)">${body}</g>`;
const TURNS = [0, 72, 144, 216, 288];

// ---- Spring: cherry boughs in the corners, a flowering meadow ----

const SPRING_LEAF = '#8fbb5c';
/** Open flowers in two tints, one seen from the side, a bud and a leaf. */
const cherryDefs = (() => {
  const flower = (id, tint) => {
    const stamens = Array.from({ length: 9 }, (_, i) => polar((i / 9) * Math.PI * 2, i % 2 ? 5.4 : 4));
    return (
      radial(`${id}g`, 12, tint) +
      `<g id="${id}"><g fill="url(#${id}g)" stroke="#e88fac" stroke-width=".5">${TURNS.map((turn) => `<path d="${petalPath(12)}" transform="rotate(${turn})"/>`).join('')}</g>` +
      `<path d="${stamens.map(([x, y]) => `M0 0L${n(x)} ${n(y)}`).join('')}" stroke="#c9466f" stroke-width=".5"/>${stamens.map(([x, y]) => `<circle cx="${n(x)}" cy="${n(y)}" r=".8" fill="#f3b63f"/>`).join('')}</g>`
    );
  };
  return (
    '<defs>' +
    flower('f', [[0, '#ee6f98'], [0.35, '#fbbcd0'], [1, '#fff0f5']]) +
    flower('d', [[0, '#d94d7d'], [0.4, '#f493b2'], [1, '#fbc6d7']]) +
    `<g id="s"><path d="M0 0V-5" stroke="#8d5a4a" stroke-width="1.2"/><g fill="#f7a9c1" stroke="#e27c9d" stroke-width=".5">${[-48, 48, -20, 20].map((turn) => `<path d="${petalPath(10)}" transform="translate(0 -5) rotate(${turn})"/>`).join('')}</g><path d="M-2.6 -4Q0 -9 2.6 -4Q0 -1 -2.6 -4Z" fill="#a8475f"/></g>` +
    `<g id="b"><path d="M0 0V-6" stroke="#8d5a4a" stroke-width="1"/><path d="M0 -4Q-5 -10 0 -15Q5 -10 0 -4Z" fill="#e8779b"/><path d="M-2 -6Q0 -9 2 -6L0 -3Z" fill="#a8475f"/></g>` +
    `<g id="l"><path d="M0 0Q-6 -9 0 -21Q6 -9 0 0Z" fill="${SPRING_LEAF}"/><path d="M0 0Q6 -9 0 -21Z" fill="#6f9f45"/></g>` +
    `</defs>`
  );
})();

/** Flowers packed around a point: darker ones behind, pale ones in front, a leaf and a bud sticking out. */
function cherryCluster(next, x, y, reach) {
  const around = (far) => {
    const [dx, dy] = polar(next() * Math.PI * 2, reach * far);
    return [x + dx, y + dy];
  };
  let body = '';
  const [lx, ly] = around(0.6);
  body += use('l', lx, ly, next() * 360, 0.6 + next() * 0.4);
  const [bx, by] = around(0.8);
  body += use(next() < 0.5 ? 'b' : 's', bx, by, 110 + next() * 140, 0.8 + next() * 0.3);
  const count = Math.max(1, Math.round(reach / 4.6));
  for (let i = 0; i < count; i += 1) body += opens(use('d', ...around(0.55 + next() * 0.55), next() * 72, 0.6 + next() * 0.3));
  for (let i = 0; i < count; i += 1) body += opens(use('f', ...around(next() * 0.75), next() * 72, 0.7 + next() * 0.4));
  return body;
}

function cherryBough({ seed, y, angle, length, width, floor, twigs }) {
  const next = random(seed);
  const main = limb(next, -14, y, angle, length, 0.22, width, floor);
  const limbs = [main];
  const clusters = [];
  for (const [share, turn, reach] of twigs) {
    const [x, ty, heading, thick] = main[Math.min(main.length - 1, Math.round(share * main.length))];
    // Twigs bend down under the weight of their flowers.
    const twig = limb(next, x, ty, heading + turn, reach, 1.45 - heading - turn, thick * 0.5, floor);
    limbs.push(twig);
    twig.forEach(([px, py], i) => {
      if (i > 1 && i % 3 === 0) clusters.push([px, py, 11 - (i / twig.length) * 6]);
    });
    const [ex, ey] = twig.at(-1);
    clusters.push([ex, ey, 5]);
  }
  main.forEach(([x, py], i) => {
    if (i > 5 && i % 5 === 0) clusters.push([x, py, 17 - (i / main.length) * 8]);
  });
  clusters.push([...main.at(-1).slice(0, 2), 7]);
  return (
    cherryDefs +
    `<g fill="#6b4238">${limbs.map((points) => `<path d="${limbPath(points)}"/>`).join('')}</g><path d="${limbPath(main, 0.3, 0.2)}" fill="#a67662"/>` +
    clusters.map(([x, py, reach]) => cherryCluster(next, x, py, reach)).join('')
  );
}

save('spring/cherry-left.svg', 440, 170, cherryBough({ seed: 12, y: 20, angle: 0, length: 410, width: 13, floor: 150, twigs: [[0.1, 0.9, 130], [0.24, 0.7, 105], [0.4, 0.75, 96], [0.52, -0.5, 60], [0.62, 0.7, 72], [0.8, 0.6, 48]] }));
save('spring/cherry-right.svg', 320, 140, mirrored(320, cherryBough({ seed: 77, y: 15, angle: 0, length: 290, width: 10, floor: 122, twigs: [[0.14, 0.9, 104], [0.34, 0.75, 78], [0.55, 0.7, 62], [0.76, 0.6, 42]] })));

const TULIPS = [['#f37d9a', '#d9527a', '#ffb3c4'], ['#ffc64d', '#eda022', '#ffe19a'], ['#b58be0', '#8d62c2', '#d6bdf2']];
/** Meadow flowers standing on `ground`, each with its own stem and leaves. */
function meadowFlower(next, kind, x, ground, height) {
  const lean = (next() - 0.5) * height * 0.22;
  const top = ground - height;
  const stem = `<path d="M${n(x)} ${n(ground)}Q${n(x)} ${n(ground - height * 0.5)} ${n(x + lean)} ${n(top)}" fill="none" stroke="#5f9440" stroke-width="${n(1 + height / 60)}"/>`;
  const head = (body, scale) => `<g transform="translate(${n(x + lean)} ${n(top)}) rotate(${n(lean)}) scale(${n(scale)})">${body}</g>`;
  if (kind < 3) {
    const [base, dark, light] = TULIPS[kind];
    const leaf = (side) => `<path d="M${n(x)} ${n(ground)}Q${n(x + side * 12)} ${n(ground - height * 0.35)} ${n(x + side * 8)} ${n(ground - height * 0.66)}Q${n(x + side * 1)} ${n(ground - height * 0.4)} ${n(x)} ${n(ground)}Z" fill="${side < 0 ? '#6fa84b' : '#85bb5a'}"/>`;
    return leaf(-1) + leaf(1) + stem + opens(head(`<path d="M-7 -4Q-9 -14 -5 -19L0 -13L5 -19Q9 -14 7 -4Q0 4 -7 -4Z" fill="${dark}"/><path d="M0 1Q-8 -8 0 -20Q8 -8 0 1Z" fill="${base}"/><path d="M-1 -2Q-5 -9 0 -17Q-1 -9 -1 -2Z" fill="${light}"/>`, 0.7 + height / 160));
  }
  if (kind === 3) {
    const petals = Array.from({ length: 11 }, (_, i) => `<ellipse cy="-6" rx="1.7" ry="4.6" transform="rotate(${n(i * 32.7)})"/>`).join('');
    return stem + opens(head(`<g fill="#fff" stroke="#b9c6de" stroke-width=".5">${petals}</g><circle r="3" fill="#f5b82e"/><circle cx="-.7" cy="-.7" r="1.4" fill="#ffd974"/>`, 0.75 + height / 200));
  }
  // Lavender: small bells along the upper half.
  let bells = '';
  for (let i = 0; i < 9; i += 1) bells += `<ellipse cx="${i % 2 ? 2.4 : -2.4}" cy="${n(i * 3)}" rx="2.6" ry="2.2" fill="${['#a98be3', '#8f6fd1', '#c3adf0'][i % 3]}"/>`;
  return stem + opens(head(bells, 0.7 + height / 150));
}

/** Blades of grass, darker behind. */
function grass(next, width, ground, low, high, count, colors) {
  return colors
    .map((color) => {
      let d = '';
      for (let i = 0; i < count; i += 1) {
        const x = next() * width;
        const height = low + next() * (high - low);
        const lean = (next() - 0.5) * height * 0.7;
        d += `M${n(x - 1.5)} ${ground}Q${n(x)} ${n(ground - height * 0.6)} ${n(x + lean)} ${n(ground - height)}Q${n(x + 1.7)} ${n(ground - height * 0.5)} ${n(x + 1.7)} ${ground}Z`;
      }
      return `<path d="${d}" fill="${color}"/>`;
    })
    .join('');
}

const butterfly = (x, y, turn, size, light, dark) =>
  `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${size})">${[-1, 1].map((side) => `<g transform="scale(${side} 1)"><path d="M0 0C3 -11 15 -13 14 -5C13 0 5 2 0 1Z" fill="${light}" stroke="${dark}" stroke-width=".9"/><path d="M0 1C5 1 11 5 8 9C5 12 1 7 0 2Z" fill="${dark}"/><circle cx="10" cy="-6" r="1.5" fill="#fff" opacity=".8"/></g>`).join('')}<path d="M0 -4V7M0 -4L-3 -9M0 -4L3 -9" stroke="#5a4038" stroke-width="1.1" fill="none" stroke-linecap="round"/></g>`;

{
  const next = random(29);
  const width = 760;
  const hills = `<path d="M0 58Q95 38 190 54T380 52T570 56T760 58V84H0Z" fill="#d9ebbd"/><path d="M0 66Q130 50 250 64T500 62T760 66V84H0Z" fill="#bfdc98"/>`;
  const back = grass(next, width, 84, 14, 34, 90, ['#a5cc79']);
  const front = grass(next, width, 84, 8, 26, 80, ['#86b95a', '#6da347']);
  let flowers = '';
  // Loose groups with room between them, not a row.
  for (const [at, kinds] of [[40, [3, 4, 3]], [128, [0, 0, 1]], [214, [3]], [292, [4, 4, 3, 4]], [396, [1, 1, 3]], [470, [2]], [548, [3, 0, 3]], [640, [4, 2, 2]], [712, [3, 1]]]) {
    kinds.forEach((kind, i) => {
      flowers += meadowFlower(next, kind, at + (i - (kinds.length - 1) / 2) * 17 + (next() - 0.5) * 8, 84, 34 + next() * 24);
    });
  }
  save('spring/meadow.svg', width, 84, hills + joined(back, width, 0) + flowers + joined(front, width, 0) + butterfly(252, 26, -18, 0.8, '#ffd27a', '#ef9a3c'), true);
}
{
  const next = random(53);
  const stand = grass(next, 96, 300, 50, 150, 16, ['#a5cc79', '#86b95a']);
  const tall = [[4, 14, 232], [3, 40, 176], [0, 24, 150], [4, 62, 142], [3, 8, 122], [2, 52, 104], [1, 78, 84], [3, 92, 58], [0, 10, 72]];
  const body = stand + tall.map(([kind, x, height]) => meadowFlower(next, kind, x, 300, height)).join('') + grass(next, 112, 300, 20, 60, 14, ['#6da347']);
  save('spring/flowers-left.svg', 120, 300, body + butterfly(84, 108, 20, 0.9, '#a9c8f5', '#6f97dd'));
  save('spring/flowers-right.svg', 120, 300, mirrored(120, body + butterfly(70, 60, -24, 0.8, '#ffc1d2', '#ee86a6')));
}
{
  const petal = `<defs>${gradient('g', [[0, '#fff0f5'], [0.55, '#fbbfd2'], [1, '#ee7fa3']])}</defs><g transform="translate(32 60)"><path d="${petalPath(56)}" fill="url(#g)" stroke="#e88fac" stroke-width="1.6"/><path d="M0 -6Q-4 -28 -1 -44" fill="none" stroke="#e88fac" stroke-width="1.6" opacity=".6"/></g>`;
  save('spring/cherry-petal.svg', 64, 64, petal);
  save('spring/cherry-blossom.svg', 64, 64, `${cherryDefs}${use('f', 32, 34, 0, 2.4)}`);
}

// ---- Summer: sunshine, tropical leaves and flowers, a beach ----

const LEAF = { deep: ['#1f8a63', '#136b4c'], fresh: ['#46b27c', '#2a9163'], lime: ['#8ccb6a', '#62ad4d'] };

/** A palm leaf from (x, y): a midrib bending under its weight; the leaflets on one side are in the shade. */
function palmLeaf(x, y, angle, length, droop, [light, dark]) {
  const [dx, dy] = polar(angle, length);
  const pointAt = (t) => [x + dx * t, y + dy * t + droop * t * t];
  const sides = [-1, 1].map((side) => {
    let d = '';
    for (let t = 0.1; t <= 1; t += 0.05) {
      const [px, py] = pointAt(t);
      const heading = Math.atan2(dy + 2 * droop * t, dx);
      const reach = length * 0.36 * Math.sin(Math.PI * (0.2 + t * 0.7)) + 7;
      const [lx, ly] = polar(heading + side * (1 - t * 0.55), reach);
      const [wx, wy] = polar(heading, reach * 0.17);
      d += `M${n(px - wx * 0.3)} ${n(py - wy * 0.3)}Q${n(px + lx * 0.5 + wx)} ${n(py + ly * 0.5 + wy)} ${n(px + lx)} ${n(py + ly + reach * 0.2)}Q${n(px + lx * 0.45 - wx * 0.6)} ${n(py + ly * 0.45 - wy * 0.6)} ${n(px - wx * 0.3)} ${n(py - wy * 0.3)}Z`;
    }
    return `<path d="${d}" fill="${side < 0 ? light : dark}"/>`;
  });
  const [ex, ey] = pointAt(1);
  return opens(`${sides.join('')}<path d="M${n(x)} ${n(y)}Q${n(x + dx * 0.5)} ${n(y + dy * 0.5)} ${n(ex)} ${n(ey)}" fill="none" stroke="#cfe8a8" stroke-width="1.6"/>`);
}

/** A split-leaf plant (monstera): a heart cut towards its midrib. */
function monstera(x, y, turn, size, [light, dark]) {
  const LOBES = 5;
  const edge = (share) => {
    const angle = 0.42 + share * (Math.PI - 0.42);
    // Round at the stem, pointed at the tip.
    return [Math.sin(angle) * 40 * (1 - 0.18 * share), Math.cos(angle) * 34 - 34 - share ** 3 * 16];
  };
  const half = (sign) => {
    let d = `M0 0Q${sign * 5} 5 ${n(sign * edge(0)[0])} ${n(edge(0)[1])}`;
    for (let i = 0; i < LOBES; i += 1) {
      const [mx, my] = edge((i + 0.42) / LOBES);
      const [ex, ey] = edge((i + 0.82) / LOBES);
      d += `Q${n(sign * mx * 1.13)} ${n(my)} ${n(sign * ex)} ${n(ey)}`;
      if (i < LOBES - 1) {
        const [sx, sy] = edge((i + 1) / LOBES);
        d += `Q${n(sign * ex * 0.5)} ${n(ey * 0.94 + 2)} ${n(sign * ex * 0.36)} ${n(ey * 0.92 + 1)}Q${n(sign * sx * 0.6)} ${n(sy * 0.98)} ${n(sign * sx)} ${n(sy)}`;
      }
    }
    return `${d}L0 -86Z`;
  };
  const veins = [16, 30, 44, 58, 70].map((v) => `M0 ${-v + 8}Q12 ${-v + 2} 22 ${-v}M0 ${-v + 8}Q-12 ${-v + 2} -22 ${-v}`).join('');
  return opens(`<g transform="translate(${n(x)} ${n(y)}) rotate(${turn}) scale(${size})"><path d="${half(-1)}" fill="${light}"/><path d="${half(1)}" fill="${dark}"/><path d="M0 14V-84${veins}" fill="none" stroke="#d5efb5" stroke-width="1.1" opacity=".7"/></g>`);
}

/** A long, glossy banana leaf. */
const bananaLeaf = (x, y, turn, size, [light, dark]) => {
  const veins = Array.from({ length: 12 }, (_, i) => `M0 ${-10 - i * 9}q9 -5 ${n(15 * Math.sin(((i + 2) / 14) * Math.PI))} -11M0 ${-10 - i * 9}q-9 -5 ${n(-15 * Math.sin(((i + 2) / 14) * Math.PI))} -11`).join('');
  return opens(`<g transform="translate(${n(x)} ${n(y)}) rotate(${turn}) scale(${size})"><path d="M0 0C-24 -28 -22 -92 0 -128Z" fill="${light}"/><path d="M0 0C24 -28 22 -92 0 -128Z" fill="${dark}"/><path d="${veins}" fill="none" stroke="#fff" stroke-width=".8" opacity=".28"/><path d="M0 6V-126" stroke="#d5efb5" stroke-width="1.6"/></g>`);
};

const FRANGIPANI = 'M0 2C-15 -3 -15 -24 -2 -28C9 -27 11 -9 0 2Z';
const summerDefs =
  `<defs>${radial('hg', 30, [[0, '#a3123f'], [0.28, '#e8386a'], [0.75, '#ff7d86'], [1, '#ffb09a']])}${radial('pg', 28, [[0.1, '#ffb51f'], [0.45, '#ffe39a'], [0.8, '#fffaf0'], [1, '#ffe9e2']])}` +
  `<g id="h"><g fill="url(#hg)" stroke="#d9446c" stroke-width=".7">${TURNS.map((turn) => `<path d="M0 0C-20 -8 -21 -27 -9 -29Q-5 -33 0 -29Q6 -33 10 -28C21 -25 18 -7 0 0Z" transform="rotate(${turn})"/>`).join('')}</g><path d="${TURNS.map((turn) => { const [x, y] = polar((turn * Math.PI) / 180 - Math.PI / 2, 21); return `M0 0L${n(x)} ${n(y)}`; }).join('')}" stroke="#c22a58" stroke-width=".8" opacity=".55"/><path d="M0 0Q8 -8 17 -21" fill="none" stroke="#ffe1b0" stroke-width="2.4" stroke-linecap="round"/>${[[17, -21], [19, -17], [13, -20], [15, -15], [19, -22], [11, -16]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.7" fill="#ffc832"/>`).join('')}</g>` +
  `<g id="p" fill="url(#pg)" stroke="#f0ad86" stroke-width=".8">${TURNS.map((turn) => `<path d="${FRANGIPANI}" transform="rotate(${turn})"/>`).join('')}</g></defs>`;
const flower = (id, x, y, turn, size) => opens(use(id, x, y, turn, size));

{
  const rays = Array.from({ length: 13 }, (_, i) => {
    const angle = -0.12 + (i / 12) * 1.8;
    const long = i % 2 ? 104 : 142;
    const [ax, ay] = polar(angle - 0.06, 57);
    const [bx, by] = polar(angle, long);
    const [cx, cy] = polar(angle + 0.06, 57);
    return opens(`<path d="M${n(ax)} ${n(ay)}L${n(bx)} ${n(by)}L${n(cx)} ${n(cy)}Z"/>`);
  }).join('');
  save(
    'summer/sun.svg',
    210,
    180,
    `<defs>${radial('g', 180, [[0.25, '#ffce54', 0.55], [0.6, '#ffdf8a', 0.22], [1, '#ffe9b0', 0]])}${radial('r', 142, [[0.45, '#ffb52e', 0.95], [1, '#ffd05c', 0.1]])}${radial('d', 58, [[0, '#fff3c4'], [0.6, '#ffd75e'], [1, '#ffb62e']])}</defs>` +
      `<circle r="180" fill="url(#g)"/><g fill="url(#r)">${rays}</g><circle r="56" fill="url(#d)"/>`,
  );
}
save(
  'summer/tropical-top.svg',
  400,
  170,
  summerDefs +
    palmLeaf(408, -8, Math.PI - 0.06, 340, 52, LEAF.deep) +
    palmLeaf(408, -8, Math.PI - 0.42, 236, 26, LEAF.fresh) +
    bananaLeaf(380, -4, -104, 1.05, LEAF.lime) +
    monstera(352, 14, -128, 1.05, LEAF.deep) +
    monstera(384, 44, -166, 0.92, LEAF.fresh) +
    flower('h', 372, 34, 12, 0.95) +
    flower('p', 330, 24, 20, 0.6) +
    flower('p', 392, 76, -14, 0.66) +
    flower('p', 348, 58, 50, 0.46),
);
{
  const corner = (mirror) =>
    palmLeaf(-10, 372, -1.34, 320, 30, LEAF.deep) +
    palmLeaf(-10, 372, -1.12, 214, 52, LEAF.fresh) +
    bananaLeaf(6, 372, mirror ? 30 : 26, 1.3, LEAF.lime) +
    monstera(44, 318, mirror ? 40 : 48, 0.92, LEAF.fresh) +
    monstera(18, 282, mirror ? 8 : 16, 0.98, LEAF.deep) +
    flower('h', mirror ? 36 : 30, mirror ? 316 : 300, 20, 0.86) +
    flower('p', 62, mirror ? 342 : 334, 0, 0.62) +
    flower('p', 14, mirror ? 272 : 258, 32, 0.5);
  save('summer/tropical-left.svg', 130, 370, summerDefs + corner(false));
  save('summer/tropical-right.svg', 130, 370, summerDefs + mirrored(130, corner(true)));
}
{
  const width = 760;
  // Whole waves, so the ends of a tile meet.
  const crest = (y, height, count) => {
    const step = width / count;
    let d = `M0 ${y}`;
    for (let i = 0; i < count; i += 1) d += `q${n(step / 4)} ${-height} ${n(step / 2)} 0t${n(step / 2)} 0`;
    return d;
  };
  const wave = (y, height, count, fill, foam) =>
    `<path d="${crest(y, height, count)}V84H0Z" fill="${fill}"/><path d="${crest(y, height, count)}" fill="none" stroke="#fff" stroke-width="${foam}" opacity=".85"/>`;
  const sparkle = [[70, 28], [188, 33], [330, 27], [452, 34], [610, 28], [700, 33]].map(([x, y]) => `M${x} ${y}h16M${x + 22} ${y}h5`).join('');
  const star = (x, y, turn, size) => {
    const arms = TURNS.map((angle) => `<path d="M-3.4 -2Q-1.6 -11 0 -12Q1.6 -11 3.4 -2Z" transform="rotate(${angle})"/>`).join('');
    return opens(`<g transform="translate(${x} ${y}) rotate(${turn}) scale(${size})"><g fill="#f58a55" stroke="#d96a38" stroke-width=".7" stroke-linejoin="round">${arms}</g><circle r="3.6" fill="#f58a55"/><path d="M0 -8V-3M7 -2L3 -1M4 6L2 2M-4 6L-2 2M-7 -2L-3 -1" stroke="#ffc9a1" stroke-width="1.3" stroke-linecap="round" stroke-dasharray=".1 2.4"/></g>`);
  };
  const shell = (x, y, turn, size) =>
    opens(`<g transform="translate(${x} ${y}) rotate(${turn}) scale(${size})"><path d="M-2.5 0Q-13 -6 -9 -12Q-6 -16 0 -15Q6 -16 9 -12Q13 -6 2.5 0Z" fill="#ffd9cf" stroke="#e69d8d" stroke-width=".8"/><path d="M0 0V-14M-1 0L-5 -13M1 0L5 -13M-2 0L-9 -9M2 0L9 -9" stroke="#e69d8d" stroke-width=".8" fill="none"/></g>`);
  const pebbles = [[96, 78], [104, 80], [286, 77], [420, 79], [588, 78], [596, 80], [668, 76]].map(([x, y], i) => `<ellipse cx="${x}" cy="${y}" rx="${2 + (i % 3)}" ry="1.6" fill="#d9b37c"/>`).join('');
  save(
    'summer/beach.svg',
    width,
    84,
    `<defs>${gradient('a', [[0, '#a6e3ef'], [1, '#5cc4dc']])}${gradient('b', [[0, '#5fcbdc'], [1, '#2aa3c6']])}${gradient('c', [[0, '#9be4e2'], [1, '#6fd0d6']])}${gradient('s', [[0, '#f6dfae'], [1, '#ecc98a']])}</defs>` +
      wave(20, 8, 5, 'url(#a)', 1.2) +
      wave(33, 10, 4, 'url(#b)', 1.6) +
      `<path d="${sparkle}" stroke="#fff" stroke-width="1.4" stroke-linecap="round" opacity=".7"/>` +
      wave(49, 9, 3, 'url(#c)', 3) +
      `<path d="${crest(62, 9, 3)}V84H0Z" fill="#fff" opacity=".9"/><path d="${crest(66, 9, 3)}V84H0Z" fill="url(#s)"/>` +
      pebbles + star(160, 74, 18, 0.9) + shell(238, 79, -12, 0.8) + star(520, 76, -20, 0.7) + shell(690, 74, 16, 0.75) + shell(344, 74, 24, 0.6),
    true,
  );
  save(
    'summer/boat.svg',
    400,
    84,
    opens(`<g transform="translate(330 30) scale(1.05)"><path d="M1 -28V0" stroke="#8a5a3a" stroke-width="1.6"/><path d="M3 -27Q18 -14 17 -3H3Z" fill="#fff" stroke="#b9cfdb" stroke-width=".8"/><path d="M-1 -23Q-11 -12 -12 -3H-1Z" fill="#ff8d6b"/><path d="M-17 0H21Q17 9 11 9H-9Q-14 8 -17 0Z" fill="#c4573c"/><path d="M-17 0H21L20 3H-16Z" fill="#fff3e2"/></g>`) +
      `<path d="M308 40q6 -3 12 0t12 0t12 0" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/>`,
  );
}
save('summer/sunlight.svg', 64, 64, `<defs><radialGradient id="g"><stop offset="0" stop-color="#ffd968"/><stop offset=".3" stop-color="#ffc83d" stop-opacity=".85"/><stop offset="1" stop-color="#ffb921" stop-opacity="0"/></radialGradient></defs><circle cx="32" cy="32" r="31" fill="url(#g)"/>`);
save('summer/frangipani.svg', 64, 64, summerDefs + use('p', 32, 33, 0, 1.02));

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

// ---- Winter: snowy fir boughs, fir trees, a warm cabin, a snowman; nothing that belongs to Christmas ----

// One color and few strokes, so a flake stays clear when it is small.
const flakeOf = (path, color, width) =>
  `<g transform="translate(32 32)" stroke="${color}" stroke-width="${width}" fill="none" stroke-linecap="round" stroke-linejoin="round">${[0, 60, 120, 180, 240, 300].map((turn) => `<path d="${path}" transform="rotate(${turn})"/>`).join('')}</g>`;
save('winter/crystal.svg', 64, 64, flakeOf('M0 0V-27M0 -13L-8 -21M0 -13L8 -21', '#86b9e2', 4.4));
save('winter/flake.svg', 64, 64, flakeOf('M0 0V-27M0 -17L-6 -23M0 -17L6 -23M0 -8L-6 -14M0 -8L6 -14', '#9cc8ea', 3.4));
// Blue enough to be seen on a white page, soft enough not to look like a bubble.
save(
  'winter/snow.svg',
  64,
  64,
  `<defs><radialGradient id="g"><stop offset="0" stop-color="#cfe5f7"/><stop offset=".5" stop-color="#b3d5f0" stop-opacity=".95"/><stop offset="1" stop-color="#a3cbea" stop-opacity="0"/></radialGradient></defs><circle cx="32" cy="32" r="30" fill="url(#g)"/>`,
);

const SNOW_LINE = '#8fbde2';
const NEEDLES = [['#1f5f68', '#2f7f80'], ['#2a7176', '#49a096'], ['#25686f', '#3c9089']];
const winterDefs =
  `<defs>${gradient('i', [[0, '#eef7fd'], [0.5, '#b9dbf4'], [1, '#7fb6e2']])}${gradient('sn', [[0, '#fff'], [0.55, '#f3f9fe'], [1, '#c6def2']])}` +
  `<g id="c"><path d="M0 -3V3" stroke="#5d4034" stroke-width="2"/><ellipse cy="13" rx="7.5" ry="12" fill="#6f4a38"/>${[4, 9, 14, 19].map((y, i) => `<path d="M${-7 + i * 0.7} ${y}q3.500 5 ${7 - i * 0.7} 0q3.500 5 ${7 - i * 0.7} 0" fill="#9b6d50" stroke="#573a2d" stroke-width=".8"/>`).join('')}<path d="M-7 5Q-6 -3 0 -2Q7 -3 7 5Q3.500 8 0 5Q-4 8 -7 5Z" fill="url(#sn)" stroke="${SNOW_LINE}" stroke-width=".7"/></g></defs>`;
const icicle = (x, y, width, length) =>
  opens(`<path d="M${n(x - width)} ${n(y)}Q${n(x - width * 0.35)} ${n(y + length * 0.45)} ${n(x)} ${n(y + length)}Q${n(x + width * 0.4)} ${n(y + length * 0.45)} ${n(x + width)} ${n(y)}Z" fill="url(#i)" stroke="#78aeda" stroke-width=".9"/><path d="M${n(x - width * 0.35)} ${n(y + 2)}L${n(x - 0.4)} ${n(y + length * 0.62)}" stroke="#fff" stroke-width="1.2" stroke-linecap="round"/>`);

/** A lumpy layer of snow lying on a line of points. */
function snowOn(next, points, depth) {
  const step = 3;
  const stops = points.filter((_, i) => i % step === 0 || i === points.length - 1);
  const [first, last] = [stops[0], stops.at(-1)];
  let d = `M${n(first[0])} ${n(first[1] + 2)}`;
  for (let i = 1; i < stops.length; i += 1) {
    const [[ax, ay], [bx, by]] = [stops[i - 1], stops[i]];
    const thick = depth * (0.75 + next() * 0.5) * (1 - (i / stops.length) * 0.45);
    d += `Q${n((ax + bx) / 2)} ${n((ay + by) / 2 - thick * 1.7)} ${n(bx)} ${n(by - (i === stops.length - 1 ? 0 : thick * 0.5))}`;
  }
  d += `Q${n(last[0] + 3)} ${n(last[1] + 3)} ${n(last[0])} ${n(last[1] + 3)}`;
  for (let i = stops.length - 1; i > 0; i -= 1) {
    const [[ax, ay], [bx, by]] = [stops[i], stops[i - 1]];
    d += `Q${n((ax + bx) / 2)} ${n((ay + by) / 2 + depth * (0.15 + next() * 0.75))} ${n(bx)} ${n(by + 2)}`;
  }
  return `<path d="${d}Z" fill="url(#sn)" stroke="${SNOW_LINE}" stroke-width=".9" stroke-linejoin="round"/>`;
}

/** A twig of fir: needles on both sides, the lighter ones in front, snow along the top. */
function firTwig(next, points, reach, depth) {
  const [dark, light] = NEEDLES[Math.floor(next() * NEEDLES.length)];
  const rows = [[dark, 1, 0.75, 2.2], [light, 0.82, 0.55, 1.5]].map(([color, size, spread, width]) => {
    let d = '';
    points.slice(0, -1).forEach(([x, y], i) => {
      const [bx, by] = points[i + 1];
      for (const share of [0, 0.36, 0.7]) {
        const [px, py] = [x + (bx - x) * share, y + (by - y) * share];
        const taper = Math.min(1, 0.55 + ((points.length - i) / points.length) * 0.7);
        for (const side of [-1, 1]) {
          const [dx, dy] = polar(points[i][2] + side * (spread + next() * 0.3), reach * size * taper * (0.8 + next() * 0.35));
          d += `M${n(px)} ${n(py)}l${n(dx)} ${n(dy)}`;
        }
      }
    });
    const [ex, ey, heading] = points.at(-1);
    for (const turn of [-0.4, 0, 0.4]) {
      const [dx, dy] = polar(heading + turn, reach * size * 0.7);
      d += `M${n(ex)} ${n(ey)}l${n(dx)} ${n(dy)}`;
    }
    return `<path d="${d}" stroke="${color}" stroke-width="${width}" stroke-linecap="round"/>`;
  });
  return `${rows.join('')}<path d="M${points.map(([x, y]) => `${n(x)} ${n(y)}`).join('L')}" fill="none" stroke="#6a4c3f" stroke-width="1.8"/>${depth ? snowOn(next, points.slice(1), depth) : ''}`;
}

function firBough({ seed, y, length, floor, twigs, cones, ice }) {
  const next = random(seed);
  const main = limb(next, -14, y, 0, length, 0.2, 13, floor);
  const on = (share) => main[Math.min(main.length - 1, Math.round(share * main.length))];
  const parts = twigs.map(([share, turn, reach]) => {
    const [x, ty, heading] = on(share);
    return opens(firTwig(next, limb(next, x, ty, heading + turn, reach, -turn * 0.45, 4, floor), 15, 6.5));
  });
  return (
    winterDefs +
    ice.map(([share, size, drop]) => icicle(on(share)[0], on(share)[1] + 5, size, drop)).join('') +
    `<path d="${limbPath(main)}" fill="#6a4c3f"/>` +
    parts.join('') +
    firTwig(next, main.slice(Math.round(main.length * 0.3)), 16, 0) +
    cones.map(([share, dy, turn, size]) => opens(use('c', on(share)[0], on(share)[1] + dy, turn, size))).join('') +
    snowOn(next, main, 11)
  );
}

save(
  'winter/bough-left.svg',
  440,
  170,
  firBough({
    seed: 19, y: 20, length: 400, floor: 142,
    twigs: [[0.03, 1.25, 104], [0.12, 0.85, 128], [0.24, 1.05, 92], [0.33, 0.7, 104], [0.46, 0.95, 78], [0.56, 0.65, 84], [0.7, 0.8, 58], [0.82, 0.55, 46]],
    cones: [[0.19, 12, 10, 1.05], [0.23, 9, -14, 0.85], [0.52, 10, 8, 0.85]],
    ice: [[0.09, 5, 66], [0.3, 4.4, 58], [0.42, 4, 50], [0.65, 3.6, 44], [0.78, 3, 34]],
  }),
);
save(
  'winter/bough-right.svg',
  330,
  140,
  mirrored(330, firBough({
    seed: 91, y: 15, length: 290, floor: 114,
    twigs: [[0.04, 1.2, 84], [0.15, 0.85, 98], [0.31, 1, 70], [0.44, 0.7, 76], [0.62, 0.85, 54], [0.78, 0.55, 42]],
    cones: [[0.25, 10, 12, 0.9], [0.55, 9, -10, 0.75]],
    ice: [[0.1, 4.4, 54], [0.38, 4, 46], [0.7, 3.2, 34]],
  })),
);

const FIR = {
  near: ['#1d5560', '#4a9a92', '#fff', '#d3e6f5', '#8fbde2'],
  middle: ['#5b919d', '#8fc0c1', '#fff', '#dcebf7', '#a9cde8'],
  far: ['#a5c6d6', '#c6dee8', '#f8fcfe', '#e3eff8', '#bcd8eb'],
};
const firDefs = Object.entries(FIR)
  .map(([name, [dark, light, snow, shade]]) => gradient(name, [[0.25, dark], [1, light]]) + gradient(`${name}S`, [[0, snow], [1, shade]], 'x2=".4" y2="1"'))
  .join('');

/** A fir standing on (x, y). Snow lies in patches on the slopes, so the green still shows between the tiers. */
function snowFir(next, x, y, height, kind) {
  const tiers = Math.max(3, Math.min(8, Math.round(height / 32) + 1));
  let body = '';
  for (let i = tiers - 1; i >= 0; i -= 1) {
    const top = -height * (1 - (i / tiers) * 0.8);
    const bottom = -height * 0.07 - height * 0.86 * (1 - (i + 1) / tiers) ** 1.08;
    const w = height * 0.31 * ((i + 1) / tiers) ** 0.9;
    const tall = bottom - top;
    /** A point on the slope: 0 at the top, 1 at the tip of the branch. */
    const slope = (sign, t) => [sign * (2 * (1 - t) * t * w * 0.34 + t * t * w), top + 2 * (1 - t) * t * tall * 0.66 + t * t * tall];
    const teeth = 6;
    let edge = '';
    for (let k = 0; k < teeth; k += 1) {
      const step = (-2 * w) / teeth;
      const sag = [0.1, 0.05, 0.02, -0.02, -0.05, -0.1][k] * tall;
      edge += `q${n(step * 0.3)} ${n(tall * 0.15 + sag * 0.5)} ${n(step)} ${n(sag)}`;
    }
    body += `<path d="M0 ${n(top)}Q${n(w * 0.34)} ${n(top + tall * 0.66)} ${n(w)} ${n(bottom)}${edge}Q${n(-w * 0.34)} ${n(top + tall * 0.66)} 0 ${n(top)}Z" fill="url(#${kind})"/>`;
    // Snow lies on the ends of the branches, in lumps of different depth, with a few patches in the middle.
    const lump = (points, deep) => {
      let d = `M${points.map(([px, py]) => `${n(px)} ${n(py)}`).join('L')}`;
      for (let k = points.length - 1; k > 0; k -= 1) {
        const [ax, ay] = points[k];
        const [bx, by] = points[k - 1];
        const drop = deep * (0.7 + next() * 0.9);
        d += `Q${n(ax * 0.75 + bx * 0.25)} ${n(ay * 0.75 + by * 0.25 + drop * 1.5)} ${n((ax + bx) / 2)} ${n((ay + by) / 2 + drop * 0.7)}T${n(bx)} ${n(by + (k > 1 ? drop * 0.5 : 0))}`;
      }
      return `<path d="${d}Z" fill="url(#${kind}S)" stroke="${FIR[kind][4]}" stroke-width="${n(Math.min(1, height / 90))}" stroke-linejoin="round"/>`;
    };
    for (const sign of [-1, 1]) {
      const from = i === 0 ? 0 : 0.46 + next() * 0.1;
      body += lump([0, 0.25, 0.5, 0.75, 1].map((share) => slope(sign, from + (0.99 - from) * share)), tall * (i === 0 ? 0.15 : 0.19));
    }
    if (i > 0 && height > 60) {
      const count = i > 2 ? 2 : 1;
      for (let k = 0; k < count; k += 1) {
        const cx = (count === 1 ? (next() - 0.5) * 0.5 : (k - 0.5) * 0.75 + (next() - 0.5) * 0.2) * w;
        const cy = bottom - tall * (0.2 + next() * 0.12);
        const half = w * (0.17 + next() * 0.1);
        body += lump([[cx - half, cy + tall * 0.03], [cx - half * 0.3, cy - tall * 0.05], [cx + half * 0.4, cy - tall * 0.04], [cx + half, cy + tall * 0.04]], tall * 0.12);
      }
    }
  }
  return `<g transform="translate(${n(x)} ${n(y)})"><path d="M${n(-height * 0.025)} ${n(-height * 0.12)}h${n(height * 0.05)}V2h${n(-height * 0.05)}Z" fill="#6a5149"/>${body}</g>`;
}

{
  const width = 760;
  const next = random(83);
  // Groups with open snow between them. The cabin stands in the widest gap: pictures are see-through.
  const far = [[96, 34], [116, 46], [140, 30], [404, 34], [426, 44], [540, 30], [560, 42], [582, 34], [712, 44], [732, 34]];
  const middle = [[24, 52], [52, 40], [448, 56], [476, 42], [660, 52]];
  const near = [[150, 56], [506, 76], [536, 54], [690, 70]];
  const trees = (list, ground, kind) => list.map(([x, height]) => opens(snowFir(next, x, ground, height, kind))).join('');
  save(
    'winter/snowy-forest.svg',
    width,
    100,
    `<defs>${firDefs}${gradient('a', [[0, '#d3e6f5'], [1, '#b4d2ea']])}${gradient('b', [[0, '#e8f3fb'], [1, '#c2dcf0']])}${gradient('d', [[0, '#fbfdff'], [1, '#d6e8f6']])}</defs>` +
      `<path d="M0 58Q95 40 190 56T380 54T570 56T760 58V100H0Z" fill="#e3eff8"/>` +
      trees(far, 64, 'far') +
      `<path d="M0 66Q95 50 190 64T380 62T570 64T760 66V100H0Z" fill="url(#a)"/>` +
      trees(middle, 76, 'middle') +
      `<path d="M0 76Q120 60 250 75T500 73T760 76V100H0Z" fill="url(#b)"/>` +
      trees(near, 90, 'near') +
      `<path d="M0 90Q140 74 280 89T540 87T760 90V100H0Z" fill="url(#d)"/><path d="M0 90Q140 74 280 89T540 87T760 90" fill="none" stroke="#a5c9e6" stroke-width="1"/>`,
    true,
  );
}
{
  const smoke = [[0, 0, 3.4], [5, -9, 4.6], [1, -20, 6]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('');
  const cabin =
    `<g transform="translate(216 104)"><rect x="17" y="-62" width="11" height="24" fill="#8d6b60"/><path d="M15 -61Q15 -67 22.500 -67Q30 -67 30 -61Z" fill="url(#sn)" stroke="${SNOW_LINE}" stroke-width=".8"/><g transform="translate(24 -76)" fill="#c3d8e8">${smoke}</g>` +
    `<path d="M-34 2V-28L0 -56L34 -28V2Z" fill="#b5734f"/><path d="M-34 -21H34M-34 -13H34M-34 -5H34" stroke="#935638" stroke-width="1.200"/>` +
    `<circle transform="translate(-14 -14)" r="40" fill="url(#w)"/><rect x="-25" y="-23" width="18" height="16" rx="1" fill="#ffdf83" stroke="#6d4030" stroke-width="2"/><path d="M-16 -23V-7M-25 -15H-7" stroke="#6d4030" stroke-width="1.400"/><path d="M-27 -6Q-16 -11 -5 -6V-4H-27Z" fill="url(#sn)" stroke="${SNOW_LINE}" stroke-width=".6"/>` +
    `<path d="M7 2V-22Q14.500 -28 22 -22V2Z" fill="#6d4030"/><circle cx="19" cy="-10" r="1.200" fill="#ffdf83"/>` +
    `<path d="M-43 -22Q-20 -40 -5 -59Q0 -64 5 -59Q20 -40 43 -22Q44 -14 36 -17Q31 -9 24 -18Q18 -13 14 -25Q6 -38 0 -39Q-7 -38 -13 -25Q-18 -12 -25 -19Q-31 -9 -36 -17Q-44 -14 -43 -22Z" fill="url(#sn)" stroke="${SNOW_LINE}" stroke-width="1"/></g>`;
  const snowman =
    `<g transform="translate(286 108)" stroke-linecap="round"><path d="M-12 -24L-24 -33M-20 -30L-24 -27M12 -24L23 -35M20 -32L25 -31" stroke="#7a5546" stroke-width="1.600" fill="none"/><g fill="url(#sn)" stroke="${SNOW_LINE}" stroke-width="1"><circle cy="-10" r="14"/><circle cy="-28" r="10.500"/><circle cy="-43" r="8"/></g>` +
    `<path d="M-9 -35.500Q0 -31 9 -35.500L8 -31.500Q0 -27.500 -8 -31.500Z" fill="#3f86c6"/><path d="M4 -31L8.500 -20L4 -19L1 -30Z" fill="#2f6fac"/><g fill="#33454f"><circle cx="-2.800" cy="-45" r="1.100"/><circle cx="2.800" cy="-45" r="1.100"/><circle cy="-25" r="1.200"/><circle cy="-20.500" r="1.200"/></g><path d="M0 -43L8 -41L0 -40.500Z" fill="#f08a3c"/>` +
    `<path d="M-8 -47Q-8 -57 0 -57Q8 -57 8 -47Z" fill="#3f86c6"/><path d="M-9 -47H9" stroke="#fff" stroke-width="3"/><circle cy="-58" r="2.600" fill="#fff" stroke="${SNOW_LINE}" stroke-width=".7"/></g>`;
  save(
    'winter/cabin.svg',
    330,
    118,
    `${winterDefs}<defs>${radial('w', 40, [[0, '#ffcf6b', 0.75], [1, '#ffcf6b', 0]])}</defs>${cabin}${opens(snowman)}<path d="M130 118Q170 98 226 104T330 118Z" fill="url(#sn)"/><path d="M150 109Q190 99 226 104T316 113" fill="none" stroke="#a5c9e6" stroke-width="1"/>`,
  );
}
{
  const drift = '<path d="M-4 354Q44 336 150 360V376H-4Z" fill="#f4f9fe" stroke="#a5c9e6" stroke-width="1"/>';
  const trees = (seed, heights) => {
    const next = random(seed);
    return `<defs>${firDefs}</defs>` + opens(snowFir(next, 84, 358, heights[1], 'middle')) + opens(snowFir(next, 22, 362, heights[0], 'near')) + opens(snowFir(next, 98, 366, heights[2], 'near'));
  };
  save('winter/firs-left.svg', 140, 370, trees(7, [330, 200, 96]) + drift);
  save('winter/firs-right.svg', 140, 370, mirrored(140, trees(31, [272, 224, 112]) + drift));
}
