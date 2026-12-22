// rack.js: the Rack design's stage, a 19-inch cabinet built from plain HTML elements placed with CSS 3D transforms.
// The page is the timeline. Every section is a keyframe for the camera and the moving parts, and scrolling scrubs
// between them. Nothing is repainted per frame: the browser only re-composites flat planes, so it stays light on
// phones. It is built off the page in small steps after the words are on the screen, then added in one go.
// One CSS pixel is one millimetre. World coordinates are y-up; CSS's y points down, so at() flips it.

const U = 44.45;                // one rack unit, mm
const RACK_W = 483;             // 19-inch faceplate
const FRONT = 400;              // z of the mounting rails
const Y0 = 120;                 // bottom of U1
const NU = 20;                  // cabinet height in U
const TOP = Y0 + NU * U;
const H = TOP + 60;             // the cabinet's overall height
const EASE = (t) => t * t * (3 - 2 * t);
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

// top to bottom
const LAYOUT = [
    { key: 'patch',   kind: 'patch',  u: 1, label: 'PATCH-A' },
    { key: 'switch',  kind: 'switch', u: 1, label: 'CORE-SW' },
    { key: 'brush',   kind: 'brush',  u: 1 },
    { key: 'router',  kind: 'router', u: 1, label: 'EDGE-FW' },
    { key: 'web',     kind: 'server', u: 2, label: 'WEB-01', led: 'green' },
    { key: 'auto',    kind: 'server', u: 1, label: 'AUTO-01', led: 'green' },
    { key: 'kvm',     kind: 'kvm',    u: 1, label: 'KVM' },
    { key: 'dash',    kind: 'server', u: 1, label: 'DASH-01', led: 'green' },
    { key: 'tools',   kind: 'server', u: 1, label: 'TOOLS-01', led: 'blue' },
    { key: 'ai',      kind: 'ai',     u: 2, label: 'AI-01' },
    { key: 'standby', kind: 'server', u: 1, label: 'STANDBY', led: 'green' },
    { key: 'backup',  kind: 'disks',  u: 4, label: 'BACKUP' },
    { key: 'ups',     kind: 'ups',    u: 2, label: 'UPS' },
    { key: 'pdu',     kind: 'pdu',    u: 1 },
];
const LIGHT = new Set(['server', 'disks']);

// ---------- building blocks ----------
function div(cls, parent, css, html) {
    const d = document.createElement('div');
    if (cls) d.className = cls;
    if (css) d.style.cssText = css;
    if (html) d.innerHTML = html;
    parent.appendChild(d);
    return d;
}
const at = (x, y, z) => `translate3d(${x}px, ${-y}px, ${z}px)`;
const group = (parent, x, y, z, more = '', cls = '') => div('g' + (cls ? ' ' + cls : ''), parent, `transform: ${at(x, y, z)} ${more}`);
// a flat w × h plane centred on its group's origin, then moved by tf
const plane = (parent, w, h, tf, cls = '', html = '') => div('p' + (cls ? ' ' + cls : ''), parent, `width:${w}px;height:${h}px;margin:${-h / 2}px 0 0 ${-w / 2}px;transform:${tf}`, html);
const FACES = {
    f: (w, h, d) => [w, h, `translateZ(${d / 2}px)`],
    k: (w, h, d) => [w, h, `rotateY(180deg) translateZ(${d / 2}px)`],
    r: (w, h, d) => [d, h, `rotateY(90deg) translateZ(${w / 2}px)`],
    l: (w, h, d) => [d, h, `rotateY(-90deg) translateZ(${w / 2}px)`],
    t: (w, h, d) => [w, d, `rotateX(90deg) translateZ(${h / 2}px)`],
    b: (w, h, d) => [w, d, `rotateX(-90deg) translateZ(${h / 2}px)`],
};
// a box: only the faces named are built, since most are never seen
function box(parent, [w, h, d], [x, y, z], mat, faces = 'frltk', html = {}, more = '') {
    const g = group(parent, x, y, z, more, mat);
    const out = { g };
    for (const f of faces) { const [pw, ph, tf] = FACES[f](w, h, d); out[f] = plane(g, pw, ph, tf, f, html[f] || ''); }
    return out;
}
// artwork drawn at its own pixel size, scaled to fill a w × h mm plane
const art = (aw, ah, w, h, inner, cls = '') => `<div class="plate ${cls}" style="width:${aw}px;height:${ah}px;transform:scale(${(w / aw).toFixed(5)},${(h / ah).toFixed(5)})">${inner}</div>`;
// a straight run between two world points: a ribbon along the axis, facing front. Every run here is seen from the
// front half of the room, so one ribbon is enough; each extra plane costs compositing work on every camera move.
function beam(parent, a, b, thick, cls, inner = '') {
    const dx = b[0] - a[0], dy = -(b[1] - a[1]), dz = b[2] - a[2];
    const L = Math.hypot(dx, dy, dz);
    const g = div('g', parent, `transform: ${at(...a)} rotateY(${Math.atan2(-dz, dx).toFixed(5)}rad) rotateZ(${Math.asin(dy / L).toFixed(5)}rad)`);
    g._rib = div('rb ' + cls, g, `width:${L.toFixed(1)}px;height:${thick}px;margin-top:${-thick / 2}px`, inner);
    return g;
}
const phase = () => `${(-Math.random() * 3).toFixed(2)}s`;

// ---------- faceplate artwork: 1024 px across the 19 inches, 96 px per U ----------
const PORT = 28 + (1024 - 300 - 24 * 28) / 23;     // the patch panel's ports, one every so many px
function faceArt(spec, y, h) {
    const W = 1024, Ht = spec.u * 96, ear = 46;
    const s = [], leds = [];
    const pos = (x, yy, w, hh) => `left:${x}px;top:${yy}px` + (w != null ? `;width:${w}px;height:${hh}px` : '');
    const el = (cls, x, yy, w, hh, extra = '') => s.push(`<i class="${cls}" style="${pos(x, yy, w, hh)};${extra}"></i>`);
    const text = (str, x, yy, size, align = '') => s.push(`<span class="ft ${align}" style="${pos(x, yy)};font-size:${size}px">${str}</span>`);
    const led = (x, yy, c, mode = '', sm = false) => leds.push(`<i class="ld ${c} ${mode}${sm ? ' sm' : ''}" style="${pos(x, yy)};--ph:${phase()}"></i>`);
    const tape = (x, yy) => s.push(`<b class="tape-art" style="${pos(x, yy)}">${spec.label}</b>`);
    // a row of n sockets, pitch px apart, drawn as one repeating background
    const ports = (x, yy, n, pitch, w, hh) => el('ports', x, yy, n * pitch, hh, `--p:${pitch.toFixed(2)}px;--w:${w}px`);

    switch (spec.kind) {
        case 'brush':
            el('brush', ear + 40, 26, W - 2 * ear - 80, 36);
            text('CABLE PASS-THROUGH', W - ear - 50, 80, 13, 'r');
            break;
        case 'patch':
            ports(150, 32, 24, PORT, 28, 30);
            text('24 × RJ45', 84, 48, 13, 'c');
            tape(786, 73);
            break;
        case 'switch': {
            // the steady lights are one element casting a shadow for each; only the busy ones are their own
            const steady = [], X = (bank, c) => 120 + bank * 380 + c * 30;
            for (let bank = 0; bank < 2; bank++) for (let r = 0; r < 2; r++) {
                ports(X(bank, 0), 20 + r * 36, 12, 30, 26, 24);
                for (let c = 0; c < 12; c++) {
                    const x = X(bank, c) + 13, yy = r ? 50 : 13, k = c * 3 + r + bank;
                    if (k % 9 === 4) led(x, yy, 'g', 'link', true);
                    else if (k % 5 === 0) steady.push(`${x}px ${yy}px 0 #3a4548`);
                    else { const col = (c + r) % 7 === 3 ? 'amber' : 'green'; steady.push(`${x}px ${yy}px 0 var(--led-${col})`, `${x}px ${yy}px 9px 1px color-mix(in srgb, var(--led-${col}) 60%, transparent)`); }
                }
            }
            leds.push(`<i class="lds" style="box-shadow:${steady.join(',')}"></i>`);
            [886, 932].forEach(sx => { for (let r = 0; r < 2; r++) el('sfp', sx, 20 + r * 36, 40, 26); });
            text('SYS', 80, 26, 11, 'c'); text('ACT', 80, 72, 11, 'c'); led(80, 48, 'g');
            tape(640, 73);   // clear of the leads, which plug into the top row
            break;
        }
        case 'router':
            ports(560, 30, 4, 44, 32, 28);
            el('sfp', 760, 28, 44, 32);
            text('WAN', 576, 76, 11); text('LAN', 664, 76, 11); text('CONSOLE', 782, 76, 11, 'c');
            text('FIREWALL', 96, 76, 13, 'c');
            led(74, 40, 'g'); led(118, 40, 'a', 'act');
            tape(356, 48);
            break;
        case 'server':
            el('grille', 330, 10, W - ear - 100 - 330, Ht - 20);
            el('bays', W - ear - 92, 12, 82, Ht - 24);
            led(92, 48, spec.key === 'web' ? 'b fault' : 'b', spec.led === 'blue' ? 'pulse' : '');
            led(126, 48, 'g', 'act');
            tape(spec.u > 1 ? 237 : 250, spec.u > 1 ? 27 : 73);
            break;
        case 'ai':
            // the one machine here with a face
            s.push(`<div class="ai-face" style="${pos(352, 18, 320, 156)}"><p class="ai-eyes"><i></i><i></i></p><i class="ai-smile"></i></div>`);
            el('grille', 712, 18, W - ear - 40 - 712, Ht - 36);
            led(92, 96, 'b', 'pulse'); led(126, 96, 'g', 'act');
            tape(246, 96);
            break;
        case 'kvm':
            el('recess', ear + 40, 14, W - 2 * ear - 80, Ht - 28);
            text('CONSOLE', W - ear - 70, 48, 13, 'r');
            el('latch', W - ear - 30, 48);
            led(100, 48, 'g');
            tape(250, 73);
            break;
        case 'disks':
            el('', ear, 0, W - 2 * ear, Ht, 'background:rgba(0,0,0,.06)');
            el('grille', W - ear - 46, 10, 40, Ht - 20);
            break;
        case 'ups':
            s.push(`<div class="lcd" style="${pos(130, 30, 300, 132)}"><b>99.9%</b><span>UPTIME, 24 X 7</span></div>`);
            for (let i = 0; i < 3; i++) el('btn-round', 486 + i * 44, 128);
            el('grille', 632, 30, W - ear - 40 - 632, Ht - 60, '--ga:.45');
            led(90, 96, 'g');
            tape(530, 58);
            break;
        case 'pdu':
            for (let i = 0; i < 8; i++) s.push(`<i class="outlet" style="${pos(130 + i * 100, 20)}"></i>`);
            text('16 A', W - ear - 14, 48, 13, 'r');
            led(80, 48, 'g');
            break;
    }
    const bd = ((y - Y0) / (TOP - Y0)).toFixed(2);   // power-on order: bottom first
    return art(W, Ht, RACK_W, h, s.join('') + `<div class="leds" style="--bd:${bd}s">${leds.join('')}</div>`, 'abs');
}
// a mounting rail: square holes and U numbers, bottom to top
const railArt = (side) => art(72, NU * 96, 60, NU * U, `<b>${Array.from({ length: NU }, (_, i) => String(NU - i).padStart(2, '0')).join('\n')}</b>`, `rail-art abs${side < 0 ? '' : ' right'}`);

// ---------- screens ----------
const SESSION = [
    ['$ anydesk 553 221 904', ''], ['connected. customer is watching', 'ok'],
    ['$ scan C:\\ for bloat', ''], ['  Windows.old         6.8 GB', 'dim'], ['  temp and caches     3.1 GB', 'dim'], ['  browser caches      2.5 GB', 'dim'],
    ['$ clean --safe', ''], ['PROGRESS', ''], ['12.4 GB freed', 'ok'], ['$ printer --wake office', ''], ['printer back online', 'ok'], ['$ _', ''],
];
const termHTML = () => `<div class="bar"><span>Remote session. You can end it at any time</span></div><ol>${SESSION.map(([line, c]) => line === 'PROGRESS'
    ? `<li class="prog" hidden><span><i></i></span><b>0 %</b></li>`
    : `<li class="${c}" hidden>${line}</li>`).join('')}<li class="cur"><i class="cursor"></i></li></ol>`;

// the dashboard on the office screen, the same sample numbers as the one in the text
function officeSVG() {
    const sales = [42, 48, 45, 56, 61, 58, 66, 72, 69, 81, 88, 96];
    const line = sales.map((v, i) => `${i ? 'L' : 'M'}${(28 + i * 38.4).toFixed(0)} ${(396 - v * 1.5).toFixed(0)}`).join('');
    const kpi = [['Sales', '$4,280'], ['Orders', '38'], ['Low stock', '6 items'], ['Unpaid', '$2,140']];
    return `<svg viewBox="0 0 768 432" width="768" height="432"><rect width="768" height="432" fill="#0F2124"/>
<g fill="#E4ECEA"><text x="28" y="50" font-size="30" font-weight="700">Today</text><text x="740" y="48" font-size="19" text-anchor="end" fill="#9AB0B1">Sample data</text></g>
${kpi.map(([k, v], i) => `<g transform="translate(${28 + i * 180} 72)"><rect width="172" height="92" rx="10" fill="#1B3237"/><text x="16" y="34" font-size="19" fill="#9AB0B1">${k}</text><text x="16" y="72" font-size="33" font-weight="700" fill="#fff">${v}</text></g>`).join('')}
<text x="28" y="206" font-size="19" fill="#9AB0B1">Sales by month</text><path d="M28 396H452M28 321H452M28 246H452" stroke="#fff" stroke-opacity=".14"/><path d="${line}L450 396H28Z" fill="#4285F4" fill-opacity=".24"/><path d="${line}" fill="none" stroke="#6FA4FF" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/>
<text x="500" y="206" font-size="19" fill="#9AB0B1">Best sellers</text>${[1, .86, .64, .46, .31].map((v, i) => `<rect x="500" y="${228 + i * 35}" width="${240 * v}" height="21" rx="4" fill="#4285F4"/>`).join('')}</svg>`;
}

const breathe = () => new Promise((done) => setTimeout(done));      // let the page answer a tap or a scroll between steps

async function init() {
    const stage = document.getElementById('stage');
    const lens = document.getElementById('stage-lens');
    const persp = document.getElementById('stage-persp');
    if (!stage || !lens || !persp || !(window.CSS && CSS.supports('transform-style', 'preserve-3d'))) return;

    const world = div('world off still', document.createDocumentFragment());
    const cam = div('g', world);              // dolly: how far the camera sits from what it looks at
    const sway = div('g sway', cam);          // a slow idle drift, run by CSS on the compositor
    const root = div('g', sway);              // orbit: yaw, pitch and the point looked at

    // ---------- the cabinet ----------
    plane(root, 400, 400, `${at(0, 1, 0)} rotateX(90deg) scale(4.4)`, 'floor');
    // only the faces the camera can reach: it never goes behind the rack, and the side panels hide the rear posts
    box(root, [620, 60, 820], [0, 30, 0], 'mat-rack', 'frlt');
    [-1, 1].forEach(sx => box(root, [36, H, 36], [sx * 292, H / 2, 392], 'mat-rack', sx > 0 ? 'fr' : 'fl'));
    box(root, [620, 24, 820], [0, H + 12, 0], 'mat-rack', 'frlt');
    [-1, 1].forEach(sx => {
        plane(root, 780, H - 60, `${at(sx * 314, H / 2 + 30, 0)} rotateY(${sx * 90}deg)`, (sx > 0 ? 'r' : 'l') + ' mat-rack');   // steel outside
        plane(root, 780, H - 60, `${at(sx * 302, H / 2 + 30, 0)} rotateY(${-sx * 90}deg)`, 'in');                               // dark inside
    });
    plane(root, 580, H - 60, at(0, H / 2 + 30, -398), 'in');
    plane(root, 300, 300, `${at(316, 620, 40)} rotateY(90deg)`, 'logo-decal', '<img src="logo.svg" alt="" width="216" height="300">');

    // ---------- units ----------
    // Everything fixed to the front shares one plane: both rails and every faceplate that never moves. The browser
    // composites one layer for them instead of one each, which is most of what a camera move costs on a phone.
    // The units that slide out (web server, console drawer, tools tray) get planes of their own, just in front.
    const MOVING = new Set(['web', 'kvm', 'tools']);
    const FW = 530;                                   // rail to rail
    const frontArt = [-1, 1].map(side => `<div style="position:absolute;left:${side < 0 ? 0 : FW - 60}px;top:0;width:60px;height:${NU * U}px">${railArt(side)}</div>`);
    const units = {};
    const focus = {};
    const uy = (k) => units[k].y;
    const frameAround = (parent, key, h, z) => {
        focus[key] = plane(parent, RACK_W + 16, h + 12, at(0, 0, z), 'focus');
        focus[key].hidden = true;
    };
    let off = 0;
    for (const spec of LAYOUT) {
        await breathe();
        const h = spec.u * U, y = Y0 + (NU - off) * U - h / 2;
        off += spec.u;
        const unit = { ...spec, y, h };
        units[spec.key] = unit;
        const g = unit.g = group(root, 0, y, 0, '', 'mat-gear');
        let holder = g;
        if (spec.kind === 'kvm') holder = unit.drawer = group(g, 0, 0, 0);
        const faceCls = 'face' + (LIGHT.has(spec.kind) ? '' : ' dark');
        if (MOVING.has(spec.key)) plane(holder, RACK_W, h - 4, `translateZ(${FRONT + 8}px)`, faceCls, faceArt(spec, y, h - 4));
        else frontArt.push(`<div class="${faceCls}" style="position:absolute;left:${(FW - RACK_W) / 2}px;top:${(TOP - y - h / 2 + 2).toFixed(2)}px;width:${RACK_W}px;height:${h - 4}px;overflow:hidden">${faceArt(spec, y, h - 4)}</div>`);

        if (spec.key === 'web' || spec.key === 'tools') {
            // a chassis that slides out on its rails: floor, sides inside and out, back. Built only to be seen pulled out.
            const ch = unit.chassis = group(g, 0, 0, 0);
            plane(ch, RACK_W, 8, `translate3d(0px, ${-(h / 2 - 2)}px, ${FRONT + 4}px) rotateX(90deg)`, 't mat-face');
            plane(ch, 436, 620, `translate3d(0px, ${h / 2 - 6}px, ${FRONT - 310}px) rotateX(90deg)`, 't');
            [-1, 1].forEach(sx => {
                plane(ch, 620, h - 12, `translate3d(${sx * 218}px, 0px, ${FRONT - 310}px) rotateY(${sx * 90}deg)`, sx > 0 ? 'r' : 'l');
                plane(ch, 620, h - 12, `translate3d(${sx * 214}px, 0px, ${FRONT - 310}px) rotateY(${-sx * 90}deg)`, 'b');
            });
            plane(ch, 436, h - 12, `translate3d(0px, 0px, ${FRONT - 618}px)`, 'b');
            ch.hidden = true;
        }
        if (spec.key === 'web') {
            unit.lid = plane(unit.chassis, 436, 600, '', 't');
            const inside = unit.inside = group(g, 0, 0, 0);
            const pcb = `<i class="chip" style="left:150px;top:300px;width:46px;height:46px"></i><i class="chip" style="left:226px;top:330px;width:30px;height:30px"></i><i class="chip" style="left:40px;top:250px;width:70px;height:22px"></i>`
                + `<svg viewBox="0 0 400 480" width="400" height="480"><g fill="none" stroke="rgba(255,255,255,.14)" stroke-width="1.5"><path d="M196 323h30M173 300v-40h70M110 261h40v40M241 345h60v-90"/></g><path d="M330 120c-30 10-60 25-90 45s-40 15-40 15" fill="none" stroke="#FABB05" stroke-width="5" stroke-linecap="round"/></svg>`;
            plane(inside, 400, 480, `translate3d(0px, ${h / 2 - 9}px, ${FRONT - 340}px) rotateX(90deg)`, 'pcb', art(400, 480, 400, 480, pcb, 'abs'));
            box(inside, [85, 30, 85], [0, -h / 2 + 24, FRONT - 400], 'mat-metal', 'frlt', { t: '<div class="fins"></div>' });
            for (let i = 0; i < 4; i++) box(inside, [4, 28, 130], [85 + i * 12, -h / 2 + 23, FRONT - 400], 'mat-ram', 'rlt');
            const fan = '<div class="fan"></div>';
            for (let i = 0; i < 3; i++) box(inside, [38, 38, 24], [-140 + i * 50, -h / 2 + 28, FRONT - 160], 'mat-ram', 'ft', { f: fan });
            box(inside, [90, 34, 170], [160, -h / 2 + 23, FRONT - 530], 'mat-gear', 'frlt');
            inside.hidden = true;
        }
        if (spec.key === 'tools') {
            // an open tray of plug-in cards: one per thing built, and room for more
            const cards = unit.cards = group(g, 0, 0, 0);
            for (let i = 0; i < 12; i++) {
                const c = group(cards, -176 + i * 32, -h / 2 + 22, FRONT - 200, '', 'card');
                c.style.setProperty('--ph', `${(i * 0.473).toFixed(2)}s`);
                plane(c, 260, 26, 'rotateY(90deg)', 'p2 card-face');
                plane(c, 8, 260, 'translate3d(0px, -15.5px, 0px) rotateX(90deg)', 'p2 card-edge-' + (i % 4));
            }
            cards.hidden = true;
        }
        if (spec.kind === 'kvm') {
            // a console drawer: it pulls out, then the screen lifts like a laptop lid
            const inside = unit.inside = group(unit.drawer, 0, 0, 0);
            const keys = `<div class="keys" style="position:absolute;left:18px;top:200px;width:400px;height:270px">${art(512, 320, 400, 270, '')}</div>`;
            box(inside, [436, h - 18, 500], [0, -3, FRONT - 250], 'mat-gear', 'trl', { t: keys });
            box(inside, [300, 12, 12], [0, 0, FRONT + 14], 'mat-metal', 'ftb');
            unit.hinge = group(inside, 0, h / 2 - 11, FRONT - 300);
            const scr = `<div style="position:absolute;left:10px;top:26px;width:400px;height:225px">${art(640, 360, 400, 225, termHTML(), 'term')}</div>`;
            box(unit.hinge, [420, 6, 280], [0, 3, 140], 'mat-gear', 'tbf', { b: scr });
            unit.term = unit.hinge.querySelector('.term');
            inside.hidden = true;
        }
        if (spec.kind === 'disks') {
            const still = [];
            for (let r = 0; r < 2; r++) for (let c = 0; c < 4; c++) {
                const x = -162.75 + c * 108.5, ty = r === 0 ? 44.5 : -44.5;
                const leds = `<div class="leds" style="--bd:${((y + ty - Y0) / (TOP - Y0)).toFixed(2)}s"><i class="ld g" style="left:222px;top:30px"></i><i class="ld b act" style="left:222px;top:56px;--ph:${phase()}"></i></div>`;
                const face = art(256, 208, 102, 82, leds, 'abs tray-art');
                if (r === 1 && c === 1) {
                    const t = group(g, x, ty, FRONT + 8);
                    box(t, [102, 82, 20], [0, 0, 10], 'mat-face', 'ftrl', { f: face });
                    unit.tray = { g: t, x, y: ty };
                } else {
                    still.push(`<div style="position:absolute;left:${(x - 51 + 213.75).toFixed(2)}px;top:${(85.5 - ty - 41).toFixed(2)}px;width:102px;height:82px;overflow:hidden">${face}</div>`);
                }
            }
            still.push(`<span class="tape3d" style="position:absolute;left:1px;top:3px;width:100px;height:18.75px;font-size:11.5px">${spec.label}</span>`);
            plane(g, 427.5, 171, `translateZ(${FRONT + 28}px)`, '', still.join(''));
        }
        if (['web', 'auto', 'kvm', 'dash', 'tools', 'ai', 'backup', 'ups', 'switch'].includes(spec.key)) {
            frameAround(unit.drawer || g, spec.key, h, FRONT + (spec.kind === 'disks' ? 30 : 12));
        }
    }
    plane(root, FW, NU * U, at(0, Y0 + NU * U / 2, FRONT + 7), 'front', frontArt.join(''));
    await breathe();

    // ---------- cables ----------
    const swY = uy('switch'), patchY = uy('patch');
    const patchPortX = (i) => ((150 + i * PORT + 14) / 1024 - 0.5) * RACK_W;
    const swPortX = (i) => ((120 + (i % 12) * 30 + Math.floor(i / 12) * 380 + 13) / 1024 - 0.5) * RACK_W;
    // every lead on the front, drawn in one plane: patch leads from the panel to the switch, the uplink out through
    // the roof, a trunk down the right-hand channel, three drops into it from the switch, and a tap to each server
    const trunkX = 284;
    const portY = (k) => uy(k) + (k === 'web' ? 20 : 0) + (k === 'backup' ? 60 : 0);
    {
        const left = -265, right = 300, top = TOP + 40, bottom = uy('ups') - 10, cw = right - left, ch = top - bottom;
        const X = (x) => (x - left).toFixed(1), Y = (yy) => (top - yy).toFixed(1);
        const colours = ['var(--harbour)', 'var(--led-green)', 'var(--led-amber)', '#E94335', '#DCE5E3'];
        const lead = (d, colour, w = 6.4) => `<path d="${d}" stroke="rgba(0,0,0,.35)" stroke-width="${w + 2.2}"/><path d="${d}" style="stroke:${colour}" stroke-width="${w}"/>`;
        let paths = lead(`M${X(trunkX)} ${Y(swY + 20)}V${Y(uy('ups') + 20)}`, 'var(--gear)', 14);
        for (let i = 0; i < 8; i++) {
            const x0 = patchPortX(i * 3), x1 = swPortX(i * 2 + (i % 2));
            paths += lead(`M${X(x0)} ${Y(patchY - 6)}C${X(x0)} ${Y(patchY - 30)} ${X(x1)} ${Y(swY + 36)} ${X(x1)} ${Y(swY + 11)}`, colours[i % 5]);
        }
        const x0 = patchPortX(0);
        paths += lead(`M${X(x0)} ${Y(patchY + 7)}C${X(x0)} ${Y(patchY + 30)} ${X(-190)} ${Y(patchY + 20)} ${X(-190)} 0`, 'var(--led-amber)', 7);
        for (let i = 0; i < 3; i++) {
            const sx = swPortX(23 - i * 2);
            paths += lead(`M${X(sx)} ${Y(swY - 12)}C${X(sx)} ${Y(swY - 34)} ${X(trunkX - 20)} ${Y(swY - 10 - i * 6)} ${X(trunkX)} ${Y(swY - 16 - i * 8)}`, colours[(i + 1) % 5]);
        }
        ['web', 'auto', 'kvm', 'dash', 'tools', 'ai', 'backup', 'router', 'standby'].forEach((k, i) => {
            const yy = portY(k);
            paths += lead(`M${X(trunkX)} ${Y(yy + 10)}C${X(trunkX - 30)} ${Y(yy + 10)} ${X(232)} ${Y(yy)} ${X(200)} ${Y(yy)}`, colours[i % 5]);
        });
        plane(root, cw, ch, at((left + right) / 2, (top + bottom) / 2, FRONT + 20), '', `<svg viewBox="0 0 ${cw} ${ch.toFixed(1)}" width="${cw}" height="${ch.toFixed(1)}" fill="none" stroke-linecap="round">${paths}</svg>`);
    }

    // ---------- the outside world: the internet, a screen in the office, and this server's four sisters ----------
    const props = {};
    {
        props.cloud = group(root, -680, 1200, 100);
        const puffs = [[0, 0, 110], [-120, -20, 85], [120, -15, 90], [30, 70, 75], [-60, 60, 60]];
        const circles = (attrs) => puffs.map(([x, y, r]) => `<circle cx="${x}" cy="${-y}" r="${r}" ${attrs}/>`).join('');
        plane(props.cloud, 460, 280, at(0, 10, 0), 'p2', `<svg viewBox="-230 -150 460 280" width="460" height="280">${circles('style="fill:color-mix(in srgb, var(--ink) 22%, var(--paper));stroke:color-mix(in srgb, var(--ink) 22%, var(--paper))" stroke-width="5"')}${circles('style="fill:var(--paper)"')}</svg>`);
        plane(props.cloud, 160, 30, at(0, -170, 6), 'p2 tape3d', '<span style="font-size:19px">INTERNET</span>');
    }
    {
        props.tv = group(root, 860, 640, 120);
        const screen = `<div style="position:absolute;left:12.5px;top:12px;width:555px;height:312px">${art(768, 432, 555, 312, officeSVG(), 'office')}</div>`;
        box(props.tv, [580, 345, 22], [0, 0, 0], 'mat-gear', 'frltk', { f: screen });
        box(props.tv, [30, 80, 30], [0, -210, 0], 'mat-gear', 'frl');
        box(props.tv, [260, 12, 140], [0, -253, 20], 'mat-gear', 'frlt');
    }
    const SISTERS = [['SERVER 2', 820, 700, 220], ['SERVER 3', 960, 520, 0], ['SERVER 4', 840, 340, 260], ['SERVER 5', 980, 160, 40]];
    props.sisters = SISTERS.map(([label, x, y, z]) => {
        const d = group(root, x, y, z);
        const front = `<span class="tape3d" style="position:absolute;left:12px;top:12px;width:92px;height:24px;font-size:14px">${label}</span><i class="grille" style="position:absolute;left:114px;top:8px;width:92px;height:32px"></i><i class="ld g act" style="left:222px;top:24px;width:9px;height:9px;margin:-4.5px;--ph:${phase()}"></i>`;
        box(d, [240, 48, 170], [0, 0, 0], 'mat-face', 'frlt', { f: front });
        return { g: d, x, y, z };
    });

    // ---------- the door: a perforated steel panel hinged on the left ----------
    const door = group(root, -310, H / 2, 445);
    plane(door, 310, (H - 70) / 2, 'translate3d(310px, 0px, 0px) scale(2)', 'p2 door-mesh');
    box(door, [14, 120, 18], [575, 0, 14], 'mat-metal', 'frlt');
    await breathe();

    // ---------- traffic: lanes of packets along the routes the data takes ----------
    const lanes = {};
    const lane = (key, pts, colour, rev = false, w = 16) => {
        const g = div('g', root);
        for (let i = 0; i + 1 < pts.length; i++) beam(g, pts[i], pts[i + 1], w, 'lane', `<i class="pk pc-${colour}${rev ? ' rev' : ''}" style="--pd:.288s"></i>`);
        g.hidden = true;
        lanes[key] = g;
    };
    const topOut = [-120, TOP + 50, 220], cloudAt = [-660, 1120, 140];
    const patchAt = [-190, patchY + 20, FRONT + 40], swOut = [250, swY, FRONT + 40];
    const trunkAt = (yy) => [trunkX, yy, FRONT + 27];
    const tapTo = (k) => [trunkAt(portY(k) + 10), [200, portY(k), FRONT + 27]];
    lane('wan', [topOut, cloudAt], 'harbour', true);
    lane('up', [topOut, patchAt, swOut, trunkAt(swY)], 'harbour');
    lane('trunk', [trunkAt(swY), trunkAt(uy('ups') + 30)], 'harbour');
    lane('tapWeb', tapTo('web'), 'harbour');
    lane('tapAuto', tapTo('auto'), 'amber');
    lane('tapDash', tapTo('dash'), 'blue');
    lane('tapTools', tapTo('tools'), 'blue');
    lane('tapAi', tapTo('ai'), 'blue', true);
    lane('tapBackup', tapTo('backup'), 'green');
    lane('tv', [swOut, [420, swY + 40, 400], [660, 700, 300], [840, 640, 140]], 'blue');
    // the dashed links to the outside world, shown with the things they connect to
    const dashes = {};
    const dashed = (key, pts) => { const g = div('g', root); for (let i = 0; i + 1 < pts.length; i++) beam(g, pts[i], pts[i + 1], 3, 'dash'); g.hidden = true; g._dash = true; dashes[key] = g; };
    dashed('wan', [[-120, TOP + 50, 220], [-450, 1080, 140], [-680, 1100, 100]]);
    SISTERS.forEach(([, x, y, z], i) => {
        const run = [[330, swY, FRONT + 60], [600, (swY + y) / 2, 420], [x - 90, y + 6, z + 90]];
        lane('lan' + i, run, 'green', false, 14);
        dashed('lan' + i, run);
    });

    // ---------- camera keyframes, one per stop on the page (distances in metres) ----------
    const DEFAULTS = { theta: 0, phi: .15, r: 2.4, tx: 0, ty: .56, tz: 0, door: 1, web: 0, kvm: 0, disk: 0, tv: 0, sisters: 0, cloud: 0, mods: 0, broken: 0, awake: 0, fWeb: 0, fAuto: 0, fDash: 0, fAi: 0, fLan: 0, fBase: 0, gWeb: 0, gAuto: 0, gKvm: 0, gDash: 0, gTools: 0, gAi: 0, gBackup: 0, gUps: 0, gSwitch: 0 };
    const m = (k) => uy(k) / 1000;
    const KF = {
        home:         { theta: .62, phi: .16, r: 3.3, ty: .6, cloud: 1, fBase: 1 },
        // something has stopped: a red light, and no traffic
        services:     { theta: -.42, phi: .15, r: 1.75, ty: m('web') - .06, tz: .3, gWeb: 1, broken: 1 },
        ai:           { theta: .3, phi: .1, r: 1.35, ty: m('ai'), tz: .3, gAi: 1, fAi: 1, awake: 1 },
        uptime:       { theta: .5, phi: .14, r: 2.8, tx: .47, ty: .46, tz: .15, sisters: 1, cloud: 1, disk: 1, fLan: 1, gUps: 1, gBackup: .7 },
        'it-support': { theta: -.36, phi: .26, r: 1.7, ty: m('kvm') + .1, tz: FRONT / 1000 + .2, kvm: 1, gKvm: 1, fBase: .3 },
        automations:  { theta: .28, phi: .08, r: 1.5, ty: (m('switch') + m('auto')) / 2, tz: .3, cloud: 1, fAuto: 1, gAuto: 1, gSwitch: 1 },
        dashboards:   { theta: .2, phi: .1, r: 2.3, tx: .66, ty: .62, tz: .05, tv: 1, fDash: 1, gDash: 1 },
        wordpress:    { theta: .34, phi: .4, r: 1.5, ty: m('web'), tz: .55, cloud: 1, web: 1, fWeb: 1, gWeb: 1 },
        portfolio:    { theta: -.5, phi: .1, r: 3.4, ty: .6, cloud: 1, fWeb: 1, fBase: .4, gWeb: 1 },
        tools:        { theta: .3, phi: .42, r: 1.45, ty: m('tools'), tz: .55, mods: 1, gTools: 1, fBase: .6 },
        how:          { theta: 1.38, phi: .46, r: 3.5, ty: .5, cloud: 1, fBase: 1 },
        contact:      { theta: .08, phi: .12, r: 3.7, ty: .42, door: 0, cloud: 1, fBase: 1 },
    };
    for (const k in KF) KF[k] = { ...DEFAULTS, ...KF[k] };

    // ---------- state: a target blended from two keyframes, eased toward every frame ----------
    const target = { ...DEFAULTS }, cur = { ...DEFAULTS };
    let blend = { a: 'home', b: 'home', t: 0, y: 0 };
    let mobile = false, visible = true, P = 1000, snapFrames = 2;
    let frame = null;   // the part of the stage the rack is framed in: { top, height } in px
    function retarget() {
        const A = KF[blend.a] || KF.home, B = KF[blend.b] || A;
        for (const k in DEFAULTS) target[k] = A[k] + (B[k] - A[k]) * blend.t;
        // a phone's window onto the rack is a short strip, so the camera stands back far enough to keep the whole
        // cabinet in it and aims nearer its middle: a close-up shows the unit in its place, not a crop of it
        if (mobile) {
            target.r = Math.max(target.r * 1.12, 2.6);
            target.ty += (.54 - target.ty) * .5;
            target.tx *= .8;
        }
    }

    function layout() {
        const W = stage.clientWidth, Hs = stage.clientHeight;
        const f = frame || { top: 0, height: Hs };
        P = (Math.min(f.height, W * 1.05) / 2) / Math.tan(15 * Math.PI / 180);
        // the lens is part of the world's own transform rather than a `perspective` on its parent: WebKit, which
        // every iPhone browser uses, ignores a `perspective` set after the page first draws, and drew the rack
        // flat and far too close
        world.style.transform = `perspective(${P.toFixed(1)}px)`;
        lens.style.transform = `translateY(${(f.top + f.height / 2 - Hs / 2).toFixed(1)}px)`;
        wake();
    }

    // ---------- boot: LEDs post from the bottom up, then the door opens ----------
    let bootT0 = null, bootPhase = '', bootDone = false;
    const bootText = (text, done) => { if (text !== bootPhase) { bootPhase = text; window.dispatchEvent(new CustomEvent('rack:boot', { detail: { text, done } })); } };

    // ---------- per frame: write only what changed ----------
    const tf = (el, v) => { if (el._tf !== v) { el._tf = v; el.style.transform = v; } };
    const show = (el, on) => { if (el.hidden === on) el.hidden = !on; };
    const mark = (cls, on) => { if (world.classList.contains(cls) !== on) world.classList.toggle(cls, on); };
    const fo = (el, v) => {
        v = v < 0.02 ? 0 : Math.min(1, v);
        show(el, v > 0);
        const s = (v * (el._dash ? .6 : 1)).toFixed(2);
        if (el._fo !== s) { el._fo = s; for (const b of el.children) b._rib.style.opacity = s; }
    };
    const scaleProp = (g, s) => { show(g, s > 0.002); return ` scale3d(${s.toFixed(3)}, ${s.toFixed(3)}, ${s.toFixed(3)})`; };
    const focusKeys = Object.keys(focus).map((k) => [focus[k], 'g' + k[0].toUpperCase() + k.slice(1)]);
    let time = 0, bootFlow = 0;

    function apply() {
        const r = cur.r * 1000;
        tf(cam, `translateZ(${(P - r).toFixed(1)}px)`);
        tf(root, `rotateX(${(-cur.phi).toFixed(4)}rad) rotateY(${(-cur.theta).toFixed(4)}rad) translate3d(${(-cur.tx * 1000).toFixed(1)}px, ${(cur.ty * 1000).toFixed(1)}px, ${(-cur.tz * 1000).toFixed(1)}px)`);

        const bt = time - bootT0;
        const bootDoor = clamp01((bt - 1.5) / 1.3);
        bootFlow = clamp01((bt - 2.4) / 1.0);
        tf(door, `${at(-310, H / 2, 445)} rotateY(${(-EASE(Math.min(cur.door, bootDoor)) * 2.95).toFixed(4)}rad)`);

        const web = units.web, wo = EASE(cur.web);
        tf(web.g, at(0, web.y, wo * 340));
        tf(web.lid, `translate3d(0px, ${-(web.h / 2 - 6)}px, ${(FRONT - 302 - EASE(clamp01((cur.web - .35) / .65)) * 240).toFixed(1)}px) rotateX(90deg)`);
        show(web.chassis, cur.web > 0.005);
        show(web.inside, cur.web > 0.3);
        const kvm = units.kvm;
        tf(kvm.drawer, `translate3d(0px, 0px, ${(EASE(clamp01(cur.kvm / .6)) * 460).toFixed(1)}px)`);
        tf(kvm.hinge, `translate3d(0px, ${-(kvm.h / 2 - 11)}px, ${FRONT - 300}px) rotateX(${(EASE(clamp01((cur.kvm - .4) / .6)) * 1.42).toFixed(4)}rad)`);
        show(kvm.inside, cur.kvm > 0.005);
        const tray = units.backup.tray;
        tf(tray.g, at(tray.x, tray.y, FRONT + 8 + EASE(cur.disk) * 85));
        const tools = units.tools;
        tf(tools.g, at(0, tools.y, EASE(cur.mods) * 340));
        show(tools.chassis, cur.mods > 0.005);
        show(tools.cards, cur.mods > 0.01);
        mark('mods-on', cur.mods > .05);
        mark('broken', cur.broken > .5);
        mark('awake', cur.awake > .4);

        // the cloud always turns to face the camera
        tf(props.cloud, `${at(-680, 1200, 100)} rotateY(${cur.theta.toFixed(4)}rad) rotateX(${cur.phi.toFixed(4)}rad)` + scaleProp(props.cloud, EASE(cur.cloud)));
        tf(props.tv, `${at(860, 640, 120)} rotateY(-0.42rad)` + scaleProp(props.tv, EASE(cur.tv)));
        props.sisters.forEach(d => tf(d.g, `${at(d.x, d.y, d.z)} rotateY(-0.2rad)` + scaleProp(d.g, EASE(cur.sisters))));

        for (const [el, key] of focusKeys) {
            const g = cur[key];
            show(el, g > 0.01);
            const s = g.toFixed(2);
            if (el._o !== s) { el._o = s; el.style.opacity = s; }
        }

        // traffic: each lane is as busy as the stops that use it
        const b = bootFlow, base = cur.fBase, all = Math.max(base, cur.fWeb, cur.fAuto, cur.fAi, cur.fDash, cur.fLan);
        fo(lanes.wan, b * cur.cloud * Math.max(base, cur.fWeb, cur.fAuto, cur.fLan * .5));
        fo(lanes.up, b * all);
        fo(lanes.trunk, b * all);
        fo(lanes.tapWeb, b * Math.max(base, cur.fWeb, cur.fAuto * .6, cur.fAi * .8));
        fo(lanes.tapAuto, b * Math.max(cur.fAuto, cur.fAi * .8));
        fo(lanes.tapDash, b * Math.max(cur.fDash, base * .4, cur.fAi * .8));
        fo(lanes.tapTools, b * base * .7);
        fo(lanes.tapAi, b * Math.max(cur.fAi, base * .5));
        fo(lanes.tapBackup, b * Math.max(cur.fLan, base * .4));
        fo(lanes.tv, b * cur.fDash * cur.tv);
        props.sisters.forEach((d, i) => { fo(lanes['lan' + i], b * cur.fLan * cur.sisters); fo(dashes['lan' + i], cur.sisters); });
        fo(dashes.wan, cur.cloud);
        screen();
    }

    // ---------- the console: a remote-support session ----------
    let screenTimer = 0;
    const term = units.kvm.term;
    const termLines = [...term.querySelectorAll('li:not(.cur)')], termCur = term.querySelector('.cur'), termOl = term.querySelector('ol');
    function drawScreen(t = performance.now() / 1000) {
        const loop = t % 14, shown = Math.floor(loop / 1.05);
        termLines.forEach((li, i) => {
            show(li, i < shown);
            if (li.classList.contains('prog') && i < shown) {
                const p = i === shown - 1 ? clamp01((loop - i * 1.05) / 1.05) : 1;
                li.querySelector('i').style.transform = `scaleX(${p.toFixed(3)})`;
                li.querySelector('b').textContent = `${Math.round(p * 100)} %`;
            }
        });
        termOl.insertBefore(termCur, termLines[shown] || null);
        termCur.style.visibility = shown < termLines.length && Math.floor(t * 2) % 2 === 0 ? 'visible' : 'hidden';
    }
    let drawnOnce = false;
    function screen() {
        const showing = cur.kvm > 0.3;
        const need = alive && visible && !document.hidden && showing;
        if (need && !screenTimer) { drawScreen(); screenTimer = setInterval(drawScreen, 150); }
        if (!need && screenTimer) { clearInterval(screenTimer); screenTimer = 0; }
        // with motion reduced the screen never runs, so it shows a finished session instead of a blank one
        if (showing && !need && !drawnOnce) { drawnOnce = true; drawScreen(13.9); }
    }

    // ---------- like a paused video, the scene holds its last frame a few seconds after the camera stops ----------
    // Running animations make the browser recomposite every plane of the cabinet on every frame, so the LEDs,
    // packets, screen and idle drift play while you scroll and for a while after, then hold still.
    let alive = false, stillTimer = 0;
    function setAlive(on) {
        if (on === alive) return;
        alive = on;
        world.classList.toggle('still', !on);
        screen();
    }
    function nudge() {
        if (reduced) return;
        setAlive(true);
        clearTimeout(stillTimer);
        stillTimer = setTimeout(() => setAlive(false), 7000);
    }

    // ---------- the loop runs only while something is moving ----------
    let raf = 0, last = 0;
    function wake() { if (!raf && visible && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(tick); } }
    function tick(now) {
        raf = 0;
        const dt = Math.min(0.05, Math.max(0, now - last) / 1000);
        last = now; time += dt;
        if (bootT0 === null) {
            bootT0 = time;
            if (blend.y > 60 || blend.a !== 'home' || reduced) bootT0 = time - 10;   // arriving mid-page: already running
        }
        const bt = time - bootT0;
        if (bt >= 0.35 && world.classList.contains('off')) { world.classList.remove('off'); if (bt < 2) world.classList.add('post'); }
        if (bt < 0.4) bootText('Powering on'); else if (bt < 1.5) bootText('Self-test'); else if (bt < 2.8) bootText('Opening the cabinet'); else if (!bootDone) { bootDone = true; bootText('', true); }

        retarget();
        const snap = snapFrames > 0;
        if (snap) snapFrames--;
        const k = 1 - Math.exp(-4.2 * dt);
        let moving = false;
        for (const key in DEFAULTS) {
            const d = target[key] - cur[key];
            if (Math.abs(d) > 1e-4) moving = true;
            cur[key] = snap ? target[key] : cur[key] + d * k;
        }
        apply();
        if (moving || bt < 3.6) { nudge(); raf = requestAnimationFrame(tick); }
    }
    document.addEventListener('visibilitychange', () => { if (document.hidden) { cancelAnimationFrame(raf); raf = 0; screen(); } else wake(); });
    window.addEventListener('resize', layout);

    window.RackStage = {
        setBlend(a, b, t, y) { blend = { a, b, t, y }; wake(); },
        setMobile(m2) { if (m2 !== mobile) { mobile = m2; wake(); } },
        setFrame(top, height) { if (!frame || frame.top !== top || frame.height !== height) { frame = { top, height }; layout(); } },
        setVisible(v) { if (v === visible) return; visible = v; if (v) { wake(); nudge(); } else { cancelAnimationFrame(raf); raf = 0; } screen(); },
    };
    persp.appendChild(world);
    layout();
    document.documentElement.classList.add('rack-ready');
    window.dispatchEvent(new Event('rack:ready'));
    wake();
}

// the words come first: the cabinet waits until they are on the screen
requestAnimationFrame(() => setTimeout(init));
