// art.mjs: the site's pictures, drawn as inline SVG (or plain HTML where they hold words), so they stay sharp at any
// size, follow light and dark mode, and cost a few hundred bytes each. They take their colours from the page:
//   --a-ink strong shapes, --a-paper surfaces, --a-soft quiet fills, --a-mute quiet lines, --a-text words,
//   and the logo's --red --amber --green --blue.
// designs/shared/art.css holds their type and motion.
import fs from 'node:fs';

const ICONS = JSON.parse(fs.readFileSync(new URL('./icons.json', import.meta.url), 'utf8'));
export const icon = (name, cls = 'ic') => {
    if (!ICONS.line[name]) throw new Error(`no icon called ${name}`);
    return `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS.line[name]}</svg>`;
};
export const brand = (name) => `<svg class="br" viewBox="0 0 24 24" fill="${ICONS.colours[name] || 'currentColor'}" aria-hidden="true">${ICONS.brand[name]}</svg>`;
export const WHATSAPP = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91C21.95 6.45 17.5 2 12.04 2zm5.8 14.13c-.24.69-1.42 1.32-1.96 1.37-.5.05-.97.24-3.27-.68-2.77-1.09-4.52-3.92-4.66-4.1-.13-.18-1.11-1.48-1.11-2.82s.7-2 .95-2.27c.25-.27.54-.34.72-.34h.52c.17 0 .39-.06.61.47.24.56.79 1.92.86 2.06.07.14.11.3.02.48-.09.18-.14.3-.27.46-.14.16-.29.36-.41.48-.14.14-.28.29-.12.56.16.27.71 1.17 1.52 1.89 1.04.93 1.92 1.22 2.19 1.36.27.14.43.11.59-.07.16-.18.68-.79.86-1.06.18-.27.36-.23.61-.14.25.09 1.59.75 1.86.89.27.14.45.2.52.32.07.11.07.66-.17 1.35z"/></svg>';

const INK = 'var(--a-ink)', PAPER = 'var(--a-paper)', SOFT = 'var(--a-soft)', MUTE = 'var(--a-mute)';
const RED = 'var(--red)', AMBER = 'var(--amber)', GREEN = 'var(--green)', BLUE = 'var(--blue)';
const svg = (cls, w, h, inner, more = '') => `<svg class="art ${cls}" viewBox="0 0 ${w} ${h}" aria-hidden="true"${more}>${inner}</svg>`;
let uid = 0;

// the hero: a cable that has come out of its socket, and goes back in. The last screen has it loose again, for you to fix
export function cable(cls = ' plugs') {
    const left = 'M-40 118C60 118 96 40 190 40s120 38 206 38', right = 'M560 78c92 0 112 44 206 44s130-66 254-66';
    return svg(`cable${cls}`, 960, 156, `
<g class="cb-l"><path d="${left}" fill="none" stroke="${BLUE}" stroke-width="16" stroke-linecap="round"/><path class="cb-flow" d="${left}" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" pathLength="100"/>
<path d="M470 62h34M470 94h34" stroke="${MUTE}" stroke-width="9" stroke-linecap="round"/>
<rect x="380" y="48" width="26" height="60" rx="9" fill="${BLUE}"/><rect x="400" y="38" width="76" height="80" rx="16" fill="${INK}"/><path d="M418 58v40M432 58v40M446 58v40" stroke="${PAPER}" stroke-opacity=".28" stroke-width="5" stroke-linecap="round"/></g>
<g class="cb-r"><path d="${right}" fill="none" stroke="${GREEN}" stroke-width="16" stroke-linecap="round"/><path class="cb-flow" d="${right}" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" pathLength="100"/>
<rect x="478" y="30" width="86" height="96" rx="18" fill="${INK}"/><circle class="cb-led" cx="534" cy="78" r="9"/></g>
<g class="cb-spark" stroke="${AMBER}" stroke-width="7" stroke-linecap="round"><path d="M477 16V2M452 22l-10-12M502 22l10-12"/></g>`, ' preserveAspectRatio="xMidYMid slice"');
}

// AI on the payroll: a robot that wears a tie to work
export const robot = () => svg('robot', 240, 224, `
<path d="M120 46V26" stroke="${INK}" stroke-width="7" stroke-linecap="round"/><circle class="rb-tip" cx="120" cy="18" r="11" fill="${AMBER}"/>
<rect x="34" y="78" width="20" height="40" rx="10" fill="${RED}"/><rect x="186" y="78" width="20" height="40" rx="10" fill="${GREEN}"/>
<rect x="46" y="44" width="148" height="108" rx="36" fill="${INK}"/><rect x="62" y="62" width="116" height="72" rx="24" fill="#0B0F1C"/>
<g class="rb-eyes" fill="#9BE8FF"><rect x="88" y="82" width="16" height="24" rx="8"/><rect x="136" y="82" width="16" height="24" rx="8"/></g>
<path d="M107 117q13 9 26 0" fill="none" stroke="#9BE8FF" stroke-width="5" stroke-linecap="round"/>
<path d="M30 226c0-40 22-62 58-62h64c36 0 58 22 58 62z" fill="${PAPER}"/><path d="M92 164l28 26 28-26z" fill="${SOFT}"/><path d="M92 164l28 26 28-26" fill="none" stroke="${MUTE}" stroke-width="4" stroke-linejoin="round"/>
<path d="M110 184h20l-5 12 9 30h-28l9-30z" fill="${RED}"/>
<rect x="160" y="190" width="30" height="40" rx="6" fill="${AMBER}"/><path d="M168 204h14M168 212h9" stroke="#1D1D1F" stroke-width="3.5" stroke-linecap="round"/>`);

// 99.9%: a thousand lights, one of them out
export function thousand(cols = 40) {
    const rows = 1000 / cols, id = `dots${++uid}`, at = [Math.round(cols * .7), Math.round(rows * .36)], cx = at[0] * 10 + 5, cy = at[1] * 10 + 5;
    return svg('thousand', cols * 10, rows * 10, `<defs><pattern id="${id}" width="10" height="10" patternUnits="userSpaceOnUse"><circle cx="5" cy="5" r="3"/></pattern></defs>
<g class="th-on" fill="url(#${id})">${Array.from({ length: rows }, (_, i) => `<rect y="${i * 10}" width="${cols * 10}" height="10" style="--i:${i}"/>`).join('')}</g><circle cx="${cx}" cy="${cy}" r="5" class="th-gap"/><circle class="th-off" cx="${cx}" cy="${cy}" r="3.6" fill="none" stroke="${RED}" stroke-width="1.8"/>`);
}

// five servers, and one of them having a day off
export function servers() {
    const one = (i) => {
        const x = 14 + i * 58, off = i === 3;
        return `<g${off ? ' class="sv-off"' : ''}><path d="M150 14C150 40 ${x + 20} 26 ${x + 20} 52" fill="none" stroke="${off ? MUTE : BLUE}" stroke-width="3"${off ? ' stroke-dasharray="1 7"' : ''} stroke-linecap="round"/>
<rect x="${x}" y="52" width="40" height="76" rx="9" fill="${INK}"/><path d="M${x + 10} 84h20M${x + 10} 96h20M${x + 10} 108h20" stroke="${PAPER}" stroke-opacity=".3" stroke-width="4" stroke-linecap="round"/><circle cx="${x + 12}" cy="67" r="4.5" fill="${off ? RED : GREEN}"${off ? '' : ` class="sv-led" style="--d:${i * .3}s"`}/></g>`;
    };
    return svg('servers', 300, 134, `${[0, 1, 2, 3, 4].map(one).join('')}<circle cx="150" cy="12" r="10" fill="${AMBER}"/>`);
}

// 24 hours, all of them lit
export function clock() {
    const ticks = Array.from({ length: 24 }, (_, i) => `<path d="M60 9v11" transform="rotate(${i * 15} 60 60)" style="--d:${(i * .05).toFixed(2)}s"/>`).join('');
    return svg('clock', 120, 120, `<g class="ck-t" stroke-width="5.5" stroke-linecap="round">${ticks}</g><path d="M60 34v26l17 10" fill="none" stroke="${INK}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>`);
}

// remote support: your cursor, and ours, on the same screen
export const session = () => svg('session', 320, 196, `
<rect x="10" y="8" width="300" height="180" rx="16" fill="${SOFT}"/><path d="M10 24a16 16 0 0 1 16-16h268a16 16 0 0 1 16 16v14H10z" fill="${INK}"/><g fill="${PAPER}" fill-opacity=".4"><circle cx="28" cy="23" r="4"/><circle cx="42" cy="23" r="4"/><circle cx="56" cy="23" r="4"/></g>
<g fill="none" stroke="${INK}" stroke-width="6" stroke-linejoin="round"><path d="M70 84V60h58v24"/><rect x="54" y="84" width="90" height="46" rx="10" fill="${PAPER}"/><path d="M74 118h50v30H74z" fill="${PAPER}"/></g>
<rect x="168" y="70" width="122" height="34" rx="17" fill="${PAPER}"/><g class="ss-bad"><circle cx="187" cy="87" r="6" fill="${RED}"/><text x="201" y="92" class="at">Offline</text></g><g class="ss-good"><circle cx="187" cy="87" r="6" fill="${GREEN}"/><text x="201" y="92" class="at">Printing</text></g>
<rect x="168" y="116" width="92" height="34" rx="17" fill="${BLUE}"/><text x="214" y="138" class="at w" text-anchor="middle">Fix it</text>
<g transform="translate(108 146)"><path d="M0 0l0 21 6-5 4 9 5-2-4-9 8-1z" fill="${PAPER}" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/></g>
<g class="ss-us"><path d="M0 0l0 21 6-5 4 9 5-2-4-9 8-1z" fill="${AMBER}" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/><rect x="16" y="18" width="74" height="22" rx="11" fill="${AMBER}"/><text x="53" y="33.5" class="at s k" text-anchor="middle">RoboCrax</text></g>`);

// typed once: an order goes in on one side and turns up everywhere else
export const flow = () => svg('flow', 320, 164, `
<g fill="none" stroke="${MUTE}" stroke-width="4" stroke-linecap="round"><path d="M112 82C160 82 156 30 208 30"/><path d="M112 82H208"/><path d="M112 82C160 82 156 134 208 134"/></g>
<g class="fl-go" fill="none" stroke="${BLUE}" stroke-width="6" stroke-linecap="round"><path pathLength="100" d="M112 82C160 82 156 30 208 30"/><path pathLength="100" d="M112 82H208"/><path pathLength="100" d="M112 82C160 82 156 134 208 134"/></g>
<rect x="8" y="42" width="106" height="80" rx="14" fill="${INK}"/><path d="M24 66h44M24 82h70M24 98h54" stroke="${PAPER}" stroke-opacity=".35" stroke-width="6" stroke-linecap="round"/><circle cx="96" cy="60" r="7" fill="${AMBER}"/>
${[['Store', 8, GREEN], ['Stock', 60, AMBER], ['Accounts', 112, RED]].map(([t, y, c]) => `<rect x="200" y="${y}" width="116" height="44" rx="12" fill="${SOFT}"/><circle cx="219" cy="${y + 22}" r="6" fill="${c}"/><text x="233" y="${y + 27}" class="at">${t}</text>`).join('')}`);

// paper in, data out
export const scan = () => svg('scan', 320, 150, `
<g transform="rotate(-6 70 78)"><rect x="24" y="16" width="92" height="120" rx="10" fill="${SOFT}"/><path d="M40 40h34M40 56h60M40 70h60M40 84h44M40 112h26" stroke="${MUTE}" stroke-width="6" stroke-linecap="round"/><path d="M78 112h22" stroke="${RED}" stroke-width="6" stroke-linecap="round"/></g>
<path class="sc-beam" d="M20 40h100" stroke="${GREEN}" stroke-width="5" stroke-linecap="round"/>
<path d="M136 76h26M152 66l11 10-11 10" fill="none" stroke="${INK}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
<rect x="182" y="20" width="128" height="112" rx="12" fill="${INK}"/><g stroke-width="7" stroke-linecap="round">${[0, 1, 2, 3].map((i) => `<path d="M198 ${42 + i * 22}h22" stroke="${[BLUE, AMBER, GREEN, RED][i]}"/><path d="M236 ${42 + i * 22}h${[56, 44, 58, 36][i]}" stroke="${PAPER}" stroke-opacity=".42"/>`).join('')}</g>`);

// the store we rescued, drawn from its two real readings
export const rescue = () => `<div class="art rescue" aria-hidden="true"><div><span>Before</span><i style="--w:100%"></i><b>100%</b></div><div><span>After</span><i style="--w:5%"></i><b>5%</b></div></div>`;

// level 5 of 5
export const level = () => `<div class="art level" aria-hidden="true">${'<i></i>'.repeat(5)}</div>`;

// the live stream controller: four pictures, one of them on air
export function stream() {
    const pic = (x, y, a, b, inner, live) => `<g${live ? ' class="st-live"' : ''}><rect x="${x}" y="${y}" width="118" height="70" rx="9" fill="${a}"/><g transform="translate(${x} ${y})" fill="${b}">${inner}</g>${live ? `<rect x="${x}" y="${y}" width="118" height="70" rx="9" fill="none" stroke="${RED}" stroke-width="6"/><rect x="${x + 9}" y="${y + 9}" width="46" height="18" rx="9" fill="${RED}"/><text x="${x + 32}" y="${y + 22}" class="at s w" text-anchor="middle">Live</text>` : ''}</g>`;
    return svg('stream', 320, 214, `<rect x="6" y="6" width="308" height="202" rx="24" fill="${INK}"/><g>
${pic(26, 24, '#2F5FD0', '#fff', '<circle cx="66" cy="34" r="11"/><path d="M44 70c0-16 9-24 22-24s22 8 22 24z"/>', true)}
${pic(156, 24, '#B0691C', '#FFE2B8', '<path d="M20 70V44h16v26zM52 70V34h16v36zM84 70V48h16v22z"/>')}
${pic(26, 106, '#1D7A5A', '#CFF5E2', '<circle cx="36" cy="38" r="8"/><circle cx="60" cy="34" r="8"/><circle cx="84" cy="38" r="8"/><path d="M22 70c0-13 6-20 14-20s14 7 14 20zM46 70c0-15 6-24 14-24s14 9 14 24zM70 70c0-13 6-20 14-20s14 7 14 20z"/>')}
${pic(156, 106, '#8A2F5A', '#FFD3E4', '<path d="M34 16h50v38H34z"/><path d="M28 60h62v5H28z"/>')}</g>
<rect x="26" y="186" width="46" height="12" rx="6" fill="${GREEN}"/><rect x="80" y="186" width="70" height="12" rx="6" fill="${PAPER}" fill-opacity=".25"/><rect x="156" y="186" width="118" height="12" rx="6" fill="${PAPER}" fill-opacity=".14"/><path d="M286 24v174" stroke="${PAPER}" stroke-opacity=".25" stroke-width="6" stroke-linecap="round"/><circle cx="286" cy="82" r="10" fill="${PAPER}"/>`);
}

// the quiz: four answers on a phone
export const quiz = () => svg('quiz', 168, 316, `
<rect x="6" y="4" width="156" height="308" rx="30" fill="${INK}"/><rect x="16" y="14" width="136" height="288" rx="21" fill="#23124F"/><rect x="62" y="22" width="44" height="7" rx="3.5" fill="#000" fill-opacity=".5"/>
<path d="M30 52h108M30 68h72" stroke="#fff" stroke-width="8" stroke-linecap="round"/><rect x="30" y="86" width="108" height="7" rx="3.5" fill="#fff" fill-opacity=".2"/><rect class="qz-time" x="30" y="86" width="108" height="7" rx="3.5" fill="${AMBER}"/>
${[[28, 108, '#E94335', 'M27 14l14 24H13z'], [86, 108, '#4285F4', 'M27 11l14 15-14 15-14-15z'], [28, 178, '#FABB05', 'M27 12a14 14 0 1 0 .1 0z'], [86, 178, '#34A851', 'M14 13h26v26H14z']].map(([x, y, c, d]) => `<g transform="translate(${x} ${y})"><rect width="54" height="60" rx="11" fill="${c}"/><path d="${d}" transform="translate(0 4)" fill="#fff"/></g>`).join('')}
<path d="M30 262h40M30 280h62" stroke="#fff" stroke-opacity=".5" stroke-width="7" stroke-linecap="round"/><path d="M112 262h26M112 280h26" stroke="${AMBER}" stroke-width="7" stroke-linecap="round"/>`);

// photos: phone, your own computer, then the cloud
export const photos = () => svg('photos', 320, 130, `
<g class="ph-go" fill="none" stroke="${BLUE}" stroke-width="5" stroke-linecap="round" stroke-dasharray="1 12"><path d="M72 66h50"/><path d="M212 66h34"/></g>
<rect x="12" y="16" width="56" height="100" rx="13" fill="${INK}"/><rect x="19" y="25" width="42" height="82" rx="7" fill="${AMBER}"/><path d="M19 88l14-19 10 11 7-8 11 14v14a7 7 0 0 1-7 7H26a7 7 0 0 1-7-7z" fill="${GREEN}"/><circle cx="49" cy="42" r="6" fill="${PAPER}"/>
<rect x="126" y="26" width="84" height="62" rx="9" fill="${INK}"/><rect x="133" y="33" width="70" height="48" rx="4" fill="${SOFT}"/><path d="M168 88v14M148 106h40" stroke="${INK}" stroke-width="8" stroke-linecap="round"/><path d="M156 57l8 8 15-16" fill="none" stroke="${GREEN}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>
<path d="M264 98a21 21 0 0 1-3-41.800 27 27 0 0 1 51-6 22 22 0 0 1-4 47.800z" fill="${BLUE}" transform="translate(-6 -4)"/>`);

// ---------- the ones that hold words are plain HTML, so their type stays a readable size ----------
// an agent asks before it acts. site.js makes the two buttons work
export const ask = () => `<div class="ask" data-ask>
<p class="ask-tag">Example</p>
<p class="ask-msg">The quote for 24 training jackets is ready. Shall I send it?</p>
<div class="ask-btns"><button type="button" data-ask-yes>Yes, send it</button><button type="button" data-ask-no>Change it first</button></div>
<div class="ask-out" aria-live="polite"></div>
</div>`;

// a dashboard with made-up numbers, and it says so
export function dash() {
    const sales = [42, 48, 45, 56, 61, 58, 66, 72, 69, 81, 88, 96], M = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const W = 520, H = 150, top = 100, x = (i) => 8 + i * (W - 16) / 11, y = (v) => H - 6 - v / top * (H - 18);
    const line = sales.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join('');
    const best = [['Desk lamp', 312], ['Canvas tote', 268], ['Blue mug', 201], ['Wool throw', 144], ['Notebook', 97]];
    return `<div class="dashb" role="img" aria-label="Example dashboard with sample data: sales today $4,280, 38 orders, 6 items low on stock, $2,140 in unpaid invoices, a line of monthly sales rising through the year, and the five best sellers"><div class="db">
<div class="db-top"><b>Today</b><span>Sample data</span></div>
<div class="db-kpis"><div><span>Sales</span><b>$4,280</b></div><div><span>Orders</span><b>38</b></div><div><span>Low stock</span><b>6 items</b></div><div><span>Unpaid</span><b>$2,140</b></div></div>
<div class="db-chart"><span class="db-h">Sales by month, $000</span><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none"><g stroke="${MUTE}" stroke-opacity=".45" stroke-width="1" vector-effect="non-scaling-stroke">${[0, 50, 100].map((v) => `<path d="M0 ${y(v)}H${W}"/>`).join('')}</g><path d="${line}L${x(11)} ${y(0)}L${x(0)} ${y(0)}Z" fill="${BLUE}" fill-opacity=".14"/><path d="${line}" fill="none" stroke="${BLUE}" stroke-width="2.5" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg><div class="db-x">${M.map((m) => `<span>${m}</span>`).join('')}</div></div>
<div class="db-bars"><span class="db-h">Best sellers, units</span>${best.map(([n, v]) => `<div><span>${n}</span><i style="--w:${(v / 312 * 100).toFixed(0)}%"></i><b>${v}</b></div>`).join('')}</div>
</div></div>`;
}
