// Writes the drawings in public/art/, ported from the approved mockup
// (docs/superpowers/specs/2026-12-30-colombia-redesign-design/mockup.html). `npm run art`; commit the result.
// Usage: node scripts/build-art.mjs [output directory]
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

// House colors: main, trim.
const P = [["#17599c", "#ffb928"], ["#b5371b", "#2f7d46"], ["#2a7343", "#ffb928"], ["#1b7f93", "#e8772a"], ["#6b3a1c", "#d8432a"], ["#d8432a", "#17599c"]];

const R = (x, y, w, h, f) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}"/>`;
const ref = (id, x, y) => `<use href="#${id}" x="${x}" y="${y}"/>`;

function door(x, y, w, h, a, b, lit) {
  if (lit) return R(x, y, w, h, lit);
  return R(x - 4, y - 4, w + 8, h + 4, b) + R(x, y, w, h, a) +
    R(x + 4, y + 6, w / 2 - 7, h * 0.4, "#0002") + R(x + w / 2 + 3, y + 6, w / 2 - 7, h * 0.4, "#0002") +
    R(x + 4, y + h * 0.55, w / 2 - 7, h * 0.38, "#0002") + R(x + w / 2 + 3, y + h * 0.55, w / 2 - 7, h * 0.38, "#0002") +
    R(x + w / 2 - 1, y, 2, h, "#0005");
}

// Parts repeated along every balcony, defined once per file.
const BEAD = `<ellipse id="bead" rx="2.7" ry="5"/>`;
const POTS = ["#d8327a", "#ffcf3d", "#e8402c"]
  .map((color, i) => {
    let o = `<g id="pot${i}"><path d="M-7 0h14l-3 11h-8z" fill="#a4522f"/><ellipse cx="0" cy="-3" rx="13" ry="8" fill="#2f7d46"/>`;
    for (const [a, b] of [[-9, -5], [-3, -9], [4, -8], [9, -3], [0, -3]]) o += `<circle cx="${a}" cy="${b}" r="3.6" fill="${color}"/>`;
    return `${o}</g>`;
  })
  .join("");

// Two-storey bahareque house: white walls, wide tiled eave, running balcony, painted plinth.
function house(x, w, h, y, n, lit) {
  const [a, b] = P[n % 6];
  const t = y - h;
  const mid = y - h * 0.47;
  const wall = lit ? "#0f2726" : n % 5 == 3 ? "#fff3cf" : "#fffdf6";
  const dk = "#0a1b1b";
  let o = R(x, t, w, h, wall);
  const k = Math.round(w / 62);
  const g = w / k;
  const on = (i) => (lit ? ((n * 3 + i * 2) % 5 < 3 ? "#ffc659" : "#1b3a38") : null);
  for (let i = 0; i < k; i++) o += door(x + g * i + g / 2 - 13, t + 22, 26, mid - t - 22, a, b, on(i));
  if (!lit) o += R(x, y - 26, w, 26, a) + R(x, y - 31, w, 5, b);
  for (let i = 0; i < k; i++) {
    const c = x + g * i + g / 2;
    if (i == n % k) o += door(c - 17, y - 68, 34, 68, a, b, on(i + 1));
    else {
      o += door(c - 14, y - 70, 28, 34, a, b, on(i + 1));
      if (!lit) o += R(c - 18, y - 36, 36, 5, b);
    }
  }
  const rc = lit ? dk : a;
  const rb = lit ? dk : b;
  o += R(x - 5, mid, w + 10, 7, rc) + R(x - 5, mid - 31, w + 10, 5, rb);
  let bars = "";
  let beads = "";
  for (let i = 0; i <= w / 8; i++) {
    const c = x + i * 8;
    bars += `M${c} ${mid - 28}V${mid}`;
    if (!lit) beads += ref("bead", c, mid - 14);
  }
  o += `<path d="${bars}" stroke="${rc}" stroke-width="2.6"/>`;
  if (beads) o += `<g fill="${rc}">${beads}</g>`;
  for (let i = 0; i <= k; i++) o += R(x + (i * (w - 5)) / k, t, 5, mid - t, rc);
  if (!lit) for (let i = 0; i < k; i++) o += ref(`pot${(n + i) % 3}`, x + g * i + g / 2 + (i % 2 ? 14 : -14), mid - 34);
  const f = lit ? dk : "#b5593a";
  o += `<path d="M${x - 15} ${t + 9}L${x + 6} ${t - 27}H${x + w - 6}L${x + w + 15} ${t + 9}Z" fill="${f}"/>`;
  if (!lit) {
    let seams = "";
    for (let i = 1; i < w / 11; i++) {
      const q = i / (w / 11);
      seams += `M${x + 6 + q * (w - 12)} ${t - 27}L${x - 15 + q * (w + 30)} ${t + 9}`;
    }
    o += `<path d="${seams}" stroke="#8c3f27" stroke-width="2.5"/><g fill="#c96a47">`;
    for (let c = x - 12; c < x + w + 14; c += 10) o += `<circle cx="${c}" cy="${t + 9}" r="5"/>`;
    o += `</g>${R(x, t + 13, w, 5, "#0002")}`;
  }
  return o;
}

function town(y, lit) {
  let o = "";
  let x = -30;
  let n = 0;
  while (x < 1640) {
    const w = [196, 252, 188, 314, 186][n % 5];
    const h = [178, 196, 166, 186, 204][n % 5];
    o += house(x, w, h, y, n, lit);
    x += w + 3;
    n++;
  }
  return o;
}

// Wax palm: very tall, thin ringed trunk, small crown.
function palm(x, y, h, s = 1) {
  let o = `<path d="M${x} ${y}V${y - h}" stroke="#efe9d6" stroke-width="${5 * s}"/>`;
  let rings = "";
  for (let i = 16; i < h; i += 15) rings += `M${x - 2.5 * s} ${y - i}h${5 * s}`;
  o += `<path d="${rings}" stroke="#a9a48e" stroke-width="1.5"/>`;
  for (const a of [-172, -150, -125, -100, -78, -54, -30, -8, 16, 164]) {
    const r = (a * Math.PI) / 180;
    const l = 36 * s;
    const X = x + Math.cos(r) * l;
    const Y = y - h + Math.sin(r) * l * 0.8 + 9 * s;
    o += `<path d="M${x} ${y - h}Q${x + Math.cos(r) * l * 0.6} ${y - h + Math.sin(r) * l - 3} ${X} ${Y}Q${x + Math.cos(r) * l * 0.5} ${y - h + Math.sin(r) * l * 0.4 + 5 * s} ${x} ${y - h}" fill="${a % 4 ? "#24613b" : "#317a48"}"/>`;
  }
  return o;
}

// The two nearer ridges of the landscape; the lower one carries the coffee rows.
const MIDDLE_RIDGE = "M0 350Q170 290 340 335T720 345Q900 290 1080 350T1600 325";
const NEAR_RIDGE = "M0 425Q260 325 620 435T1240 430T1600 395";

const mist = (id) =>
  `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".6" stop-color="#fff" stop-opacity=".5"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>`;

const ridge = (d) => `<path d="${d}V700H0Z" fill="#569a72"/><path d="${d}V430H0Z" fill="url(#mist)"/>`;

function nearRidge() {
  let rows = "";
  for (let j = 0; j < 11; j++) {
    rows += `<path d="M-20 ${418 + j * 17}Q260 ${318 + j * 19} 620 ${430 + j * 17}T1240 ${424 + j * 17}T1640 ${388 + j * 17}" stroke="${j % 2 ? "#256b3a" : "#2d7a42"}" stroke-width="10" stroke-dasharray="1 15" stroke-linecap="round" fill="none"/>`;
  }
  return `<path d="${NEAR_RIDGE}V700H0Z" fill="#3f9150"/><g clip-path="url(#hill)">${rows}</g>`;
}

const HILL_CLIP = `<clipPath id="hill"><path d="${NEAR_RIDGE}V700H0Z"/></clipPath>`;

// WILLYS as stroked paths (cap height 7.1, baseline -73.5): an SVG used as an image cannot load a font.
const LETTERING = `<path d="M38.9 -80.6L41.1 -73.8L43.4 -80L45.7 -73.8L47.9 -80.6M51.3 -80.6V-73.5M55.1 -80.6V-74.5H59.7M61.7 -80.6V-74.5H66.3M66.9 -80.6L69.7 -76.7L72.5 -80.6M69.7 -77V-73.5M80 -79C79.5 -79.7 78.8 -79.9 77.9 -79.9C76.6 -79.9 75.8 -79.3 75.8 -78.5C75.8 -77.6 76.7 -77.3 78 -77C79.4 -76.7 80.2 -76.3 80.2 -75.5C80.2 -74.7 79.3 -74.3 78 -74.3C76.9 -74.3 76.1 -74.6 75.6 -75.3" fill="none" stroke="#fff0d0" stroke-width="1.8" stroke-miterlimit="1.5"/>`;

// Willys CJ in side view, facing right, loaded for a yipao. The wheel is defined once, in WHEEL.
function wheelDef() {
  let o = `<g id="wheel"><circle cx="0" cy="-27" r="27" fill="#23201d"/>`;
  let tread = "";
  for (let a = 0; a < 24; a++) {
    const r = (a * Math.PI) / 12;
    tread += `M${Math.cos(r) * 24} ${-27 + Math.sin(r) * 24}L${Math.cos(r) * 28.5} ${-27 + Math.sin(r) * 28.5}`;
  }
  o += `<path d="${tread}" stroke="#23201d" stroke-width="4"/>`;
  o += `<circle cx="0" cy="-27" r="20" fill="none" stroke="#3a3531" stroke-width="2"/><circle cx="0" cy="-27" r="15.5" fill="#f3e7cb"/><circle cx="0" cy="-27" r="11.5" fill="#c22f1c"/><circle cx="0" cy="-27" r="5" fill="#f3e7cb"/>`;
  for (let a = 0; a < 5; a++) {
    const r = a * 1.257;
    o += `<circle cx="${Math.cos(r) * 8.3}" cy="${-27 + Math.sin(r) * 8.3}" r="1.4" fill="#5d150b"/>`;
  }
  return `${o}</g>`;
}

function jeep(X, Y) {
  const sack=(x,y,w=50,t=0)=>`<g transform="translate(${x} ${y}) rotate(${t})"><path d="M4 -26Q${w/2} -33 ${w-4} -26Q${w+4} -14 ${w-3} -1Q${w/2} 4 3 -1Q-4 -14 4 -26Z" fill="#dcbc84" stroke="#a37d46" stroke-width="1.6"/><path d="M4 -26l-6 -5M4 -26l-7 2M${w-4} -26l6 -5M${w-4} -26l7 2" stroke="#a37d46" stroke-width="2.4" stroke-linecap="round"/><path d="M10 -5Q${w/2} -1 ${w-10} -5" stroke="#c4a068" stroke-width="2" fill="none"/><path d="M${w*.3} -30V1M${w*.7} -30V1" stroke="#b5372a" stroke-width="2.4"/><ellipse cx="${w/2}" cy="-14" rx="5" ry="6.5" fill="#7b4a26"/><path d="M${w/2} -20q-3 6 0 12" stroke="#dcbc84" stroke-width="1.4" fill="none"/></g>`;
  let bananas='';for(let i=0;i<7;i++)bananas+=`<path d="M${26+i*8} -159q${-7+i*2} 12 ${2-i*.6} 21" stroke="${i%2?'#5f8a2c':'#a5c04a'}" stroke-width="6.5" stroke-linecap="round" fill="none"/>`;
  return `<g transform="translate(${X} ${Y})"><ellipse cx="140" cy="0" rx="158" ry="6" fill="#0003"/>
<path d="M20 -32H262" stroke="#2b2622" stroke-width="9"/>
${sack(4,-82,52,-2)}${sack(54,-83,50,1)}${sack(8,-110,50,2)}${sack(56,-111,48,-2)}${sack(30,-138,52,-1)}
${bananas}<path d="M28 -162q20 -7 42 0" stroke="#6b4a22" stroke-width="5" stroke-linecap="round" fill="none"/>
<path d="M2 -84L30 -141M108 -84L82 -141" stroke="#f3e7cb" stroke-width="2"/>
<path d="M122 -78q-3 -29 4 -32h7q4 3 2 32z" fill="#4a2a17"/><path d="M116 -80h26v7h-26z" fill="#5f371e"/>
<path d="M0 -84H110Q116 -84 118 -76Q121 -53 134 -53H150Q159 -53 160 -64V-87H176L252 -80Q262 -79 262 -70V-36H250A34 34 0 0 0 186 -36H94A34 34 0 0 0 26 -36H0Z" fill="#c22f1c"/>
<path d="M0 -84H110Q116 -84 118 -76L119 -72H0Z" fill="#dc4a31"/><path d="M161 -87H176L252 -80Q259 -79 261 -75L161 -80Z" fill="#dc4a31"/>
<path d="M26 -36A34 34 0 0 1 94 -36H88A28 28 0 0 0 32 -36Z" fill="#8a1c0e"/><path d="M178 -40Q184 -68 214 -68H238Q258 -68 262 -52L255 -50Q250 -61 236 -61H216Q194 -61 187 -40Z" fill="#a32413"/>
<path d="M94 -36H186V-29H94Z" fill="#8a1c0e"/>
<path d="M172 -76V-44M172 -58H164" stroke="#8a1c0e" stroke-width="1.8" fill="none"/>
<path d="M192 -77v7M199 -76v7M206 -76v6M213 -75v6" stroke="#8a1c0e" stroke-width="2.6" stroke-linecap="round"/>
<path d="M168 -87L159 -128" stroke="#2b2622" stroke-width="4.5" stroke-linecap="round"/><path d="M165 -91L158 -125L163 -126L170 -91Z" fill="#cfeaf2"/>
<path d="M160 -84L143 -96" stroke="#2b2622" stroke-width="3.5"/><path d="M137 -106L149 -87" stroke="#2b2622" stroke-width="4.5" stroke-linecap="round"/>
<path d="M262 -76h6v40h-6z" fill="#a32413"/><path d="M264 -72v32" stroke="#5d150b" stroke-width="1.6"/><circle cx="268" cy="-63" r="7.5" fill="#f3e7cb"/><path d="M268 -70.500a7.500 7.500 0 0 1 0 15z" fill="#ffe27a"/>
<path d="M256 -37H282V-28H256Z" fill="#2b2622"/><path d="M-10 -41H6V-32H-10Z" fill="#2b2622"/>
<rect x="6" y="-67" width="22" height="25" rx="3" fill="#a32413"/><path d="M9 -64l16 19M25 -64l-16 19" stroke="#8a1c0e" stroke-width="3"/>
${LETTERING}
<use href="#wheel" x="60"/><use href="#wheel" x="218"/></g>`;
}

function landscape() {
  let palms = "";
  for (const args of [[48, 480, 120, 0.9], [104, 470, 80, 0.8], [1450, 470, 270, 1.1], [1520, 460, 215], [1572, 475, 300, 1.1], [1392, 470, 180, 0.9]]) palms += palm(...args);
  return `<defs>${mist("mist")}${HILL_CLIP}${BEAD}${POTS}${wheelDef()}</defs>` +
    `<circle cx="1530" cy="70" r="62" fill="#ffd95a"/>` +
    // Nevado del Ruiz
    `<g transform="translate(-385 38)"><path d="M760 330Q900 262 1010 214Q1050 188 1100 186L1140 192L1190 184Q1240 188 1290 220Q1400 270 1560 330Z" fill="#8fb9c4"/><path d="M968 234Q1050 188 1100 186L1140 192L1190 184Q1240 188 1306 228Q1280 226 1262 244Q1236 222 1208 240Q1180 220 1150 244Q1112 218 1084 240Q1050 222 1030 246Q1000 228 968 234Z" fill="#fff"/></g>` +
    `<path d="M0 285Q130 225 280 275Q420 320 560 280Q700 240 850 295Q1010 340 1160 300Q1330 250 1600 300V700H0Z" fill="#86b8a5"/><path d="M0 285Q130 225 280 275Q420 320 560 280Q700 240 850 295Q1010 340 1160 300Q1330 250 1600 300V390H0Z" fill="url(#mist)"/>` +
    ridge(MIDDLE_RIDGE) + palm(850, 450, 105, 0.7) + palm(890, 455, 135, 0.75) + palm(935, 455, 95, 0.65) +
    nearRidge() + palms +
    town(662) +
    `<rect y="660" width="1600" height="40" fill="#b9ab94"/><path d="M0 668H1600M0 684H1600" stroke="#9d8f78" stroke-width="3" stroke-dasharray="26 7"/>` +
    jeep(658, 694);
}

function nightTown() {
  return `<path d="M0 150Q200 50 480 110T1000 100T1600 70V330H0Z" fill="#569a72"/><path d="M0 190Q300 90 640 160T1200 140T1600 150V330H0Z" fill="#2a7343"/>${town(330, true)}`;
}

// The landscape's two nearer ridges, raised by 230 to fit a 240px strip. Palm crowns sit where they would be with
// palms 0.7 as tall (the one at x=104 is taller, to clear the near ridge), so no crown is cut at the top; every trunk
// runs past the bottom edge. The far ridge has its own control point at x=900, which removes a corner at x=720.
function hills() {
  const palms = (list) =>
    list.map(([x, y, h, s = 1, tall = 0.7]) => palm(x, 250, 250 - (y - 230 - h * tall), s)).join("");
  return `<defs>${mist("mist")}${HILL_CLIP}</defs>` +
    `<g transform="translate(0 -230)">${ridge(MIDDLE_RIDGE.replace("Q900 290", "Q900 315"))}</g>` +
    palms([[850, 450, 105, 0.7], [890, 455, 135, 0.75], [935, 455, 95, 0.65]]) +
    `<g transform="translate(0 -230)">${nearRidge()}</g>` +
    palms([[48, 480, 120, 0.9], [104, 470, 80, 0.8, 1], [1450, 470, 270, 1.1], [1520, 460, 215], [1572, 475, 300, 1.1], [1392, 470, 180, 0.9]]);
}

// The turned-wood balcony rail of the Eje Cafetero.
function chambrana() {
  let o = `<rect width="96" height="30" fill="#fffaf0"/>`;
  for (let i = 0; i < 8; i++) {
    const x = i * 12 + 6;
    o += `<path d="M${x} 5V25" stroke="#17599c" stroke-width="3"/><ellipse cx="${x}" cy="15" rx="3.6" ry="5" fill="${i % 4 == 1 ? "#d8432a" : "#17599c"}"/>`;
  }
  return `${o}<rect width="96" height="6" fill="#ffb928"/><rect y="24" width="96" height="6" fill="#d8432a"/>`;
}

function flowers() {
  let o = "";
  const colors = ["#d92e7c", "#ffcf3d", "#fff", "#e8502c", "#d92e7c"];
  for (let i = 0; i < 34; i++) {
    const x = 22 + i * 16.8;
    const y = 34 + ((i * 37) % 30);
    o += `<ellipse cx="${x + 7}" cy="${y + 16}" rx="15" ry="8" fill="${i % 2 ? "#2f7d46" : "#1f5a37"}" transform="rotate(${((i * 47) % 90) - 45} ${x + 7} ${y + 16})"/>`;
  }
  for (let i = 0; i < 27; i++) {
    const x = 26 + i * 21;
    const y = 24 + ((i * 29) % 34);
    const c = colors[i % 5];
    for (let k = 0; k < 5; k++) {
      const a = k * 1.257 + i;
      o += `<circle cx="${x + Math.cos(a) * 7}" cy="${y + Math.sin(a) * 7}" r="6" fill="${c}"/>`;
    }
    o += `<circle cx="${x}" cy="${y}" r="4" fill="${c == "#ffcf3d" ? "#a4462a" : "#ffb928"}"/>`;
  }
  return `${o}<rect x="4" y="66" width="592" height="40" fill="#c93f1e"/><rect x="4" y="66" width="592" height="8" fill="#ffb928"/>`;
}

function coffee() {
  let o = `<path d="M0 400Q240 330 520 60" stroke="#6fae5f" stroke-width="7" fill="none"/>`;
  [[70, 382], [170, 340], [270, 280], [365, 205], [450, 130]].forEach(([x, y], i) => {
    for (const s of [-1, 1]) o += `<path transform="translate(${x} ${y}) rotate(${-38 + s * 62})" d="M0 0Q50 -42 130 0Q50 42 0 0" fill="${s > 0 ? "#2f7d46" : "#3d9152"}"/>`;
    for (let k = 0; k < 4; k++) o += `<circle cx="${x + (k % 2) * 24 - 8}" cy="${y + (k >> 1) * 22 - 10}" r="13" fill="${(i + k) % 4 ? "#e0402a" : "#ffb928"}"/>`;
  });
  return o;
}

// One decimal in geometry attributes only, so colors such as #d92e7c are never touched.
const round = (svg) =>
  svg.replace(/ (d|x|y|cx|cy|r|rx|ry|width|height|transform|stroke-width)="([^"]*)"/g, (_, name, value) => {
    const rounded = value.replace(/-?(?:\d*\.\d+|\d+)(?:e-?\d+)?/g, (n) => String(Math.round(Number(n) * 10) / 10));
    return ` ${name}="${rounded}"`;
  });

const drawing = (width, height, body) =>
  `${round(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">${body}</svg>`)}\n`;

const files = {
  "town.svg": drawing(1600, 700, landscape()),
  "town-night.svg": drawing(1600, 330, nightTown()),
  "hills.svg": drawing(1600, 240, hills()),
  "chambrana.svg": drawing(96, 30, chambrana()),
  "flowers.svg": drawing(600, 110, flowers()),
  "coffee.svg": drawing(560, 420, coffee()),
};

const out = process.argv[2] ?? fileURLToPath(new URL("../public/art", import.meta.url));
mkdirSync(out, { recursive: true });
for (const [name, svg] of Object.entries(files)) writeFileSync(join(out, name), svg);
