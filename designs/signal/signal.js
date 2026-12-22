// signal.js: the Dots design's stage. One cloud of points takes a new shape for every section.
// Scrolling morphs the cloud from one section's shape into the next. The pointer parts the cloud as it passes
// through, a drag turns the shape and a click beside the text sends a pulse through it.
// It is plain WebGL with no library. Each shape is drawn up once and handed to the graphics card once; from then on a
// morph only changes which two shapes are being blended. One draw call a frame, and the loop sleeps when nothing moves.

const canvas = document.getElementById('stage-canvas');
const stageEl = document.getElementById('stage');
const hint = document.getElementById('stage-hint');
const header = document.querySelector('.site-head');
const progressEl = document.querySelector('.progress i');
const root = document.documentElement;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const phoneMQ = matchMedia('(max-width: 959.98px)');

const COUNT = phoneMQ.matches ? 9000 : 18000;
const CORE = Math.floor(COUNT * .92);           // the rest drift as dust around the shape
const FOV = 35, HALF = Math.tan(FOV * Math.PI / 360);
const HOLD_MS = 8000;                           // keep breathing this long after the last scroll or pointer move

// which shape each section takes
const SHAPE_OF = {
    home: 'logo', services: 'wrench', ai: 'robot', uptime: 'lights', 'it-support': 'laptop', automations: 'knot',
    dashboards: 'dash', wordpress: 'rack', portfolio: 'windows', tools: 'gear', how: 'rings', contact: 'chat',
    // the Jellyfin page
    jellyfin: 'play', 'jf-plans': 'rack', 'jf-features': 'multiview', 'jf-setup': 'laptop', 'tv-setup': 'code',
};
// spin: turns continuously (rad/s); amp: sways about facing you instead; tilt: looks down on it; fill: share of the frame
const POSE = {
    void:      { amp: 0,   tilt: 0,   fill: .9 },
    logo:      { amp: .45, tilt: .05, fill: .8 },
    wrench:    { amp: .6,  tilt: .08, fill: .84 },
    robot:     { amp: .42, tilt: .06, fill: .9 },
    lights:    { spin: .16, tilt: .42, fill: .82 },
    laptop:    { amp: .55, tilt: .34, fill: .88 },
    knot:      { spin: .2,  tilt: .22, fill: .86 },
    dash:      { spin: .14, tilt: .32, fill: .82 },
    rack:      { spin: .16, tilt: .16, fill: .86 },
    windows:   { amp: .24, tilt: .05, fill: .94 },
    gear:      { amp: .45, tilt: .12, fill: .8, roll: .14 },
    rings:     { spin: .24, tilt: .4,  fill: .84 },
    chat:      { amp: .34, tilt: .05, fill: .8 },
    play:      { amp: .3,  tilt: .04, fill: .82 },
    multiview: { amp: .28, tilt: .05, fill: .84 },
    code:      { amp: .26, tilt: .04, fill: .84 },
};

// ---------- colours, straight into the shader as sRGB ----------
const hex = (h) => [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255];
const C = { red: hex('#E94335'), amber: hex('#FABB05'), green: hex('#34A851'), blue: hex('#4285F4'), white: hex('#EEF0FB'), mist: hex('#8890C4') };
const mixC = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

// ---------- small maths ----------
function rng(seed) {
    let a = seed >>> 0;
    return () => {
        a = (a + 0x6D2B79F5) >>> 0;
        let t = a;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}
const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const gauss = (r) => (r() + r() + r() - 1.5) / 1.5;
function sphere(r) { const z = r() * 2 - 1, t = r() * TAU, s = Math.sqrt(1 - z * z); return [s * Math.cos(t), s * Math.sin(t), z]; }
// a point on the outline of a w × h rectangle centred on 0, t in 0..1
function perimeter(t, w, h) {
    let e = t * 2 * (w + h);
    if (e < w) return [e - w / 2, h / 2];
    e -= w; if (e < h) return [w / 2, h / 2 - e];
    e -= h; if (e < w) return [w / 2 - e, -h / 2];
    e -= w; return [-w / 2, -h / 2 + e];
}
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
function rrect(g, x, y, w, h, r) {
    g.beginPath();
    if (g.roundRect) return g.roundRect(x, y, w, h, r);
    g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}

// ---------- a cloud: CORE points that draw the shape, then dust ----------
const STRIDE = 16;                              // per point: x, y, z as floats, then the colour as four bytes, halved so it can run past white
class Cloud {
    constructor(seed) {
        this.pos = new Float32Array(CORE * 3);
        this.col = new Float32Array(CORE * 3);
        this.n = 0;
        this.r = rng(seed);
    }
    get full() { return this.n >= CORE; }
    add(x, y, z, c, b = 1) {
        if (this.n >= CORE) return;
        const k = this.n++ * 3;
        this.pos[k] = x; this.pos[k + 1] = y; this.pos[k + 2] = z;
        this.col[k] = c[0] * b; this.col[k + 1] = c[1] * b; this.col[k + 2] = c[2] * b;
    }
    // top up any shortfall, centre it, order the points top to bottom so every morph sweeps down the shape,
    // then scatter the dust and note how big the shape is for framing
    finish() {
        const r = this.r, p = this.pos, c = this.col, have = Math.max(1, this.n);
        while (this.n < CORE) {
            const j = Math.floor(r() * have) * 3;
            this.add(p[j] + gauss(r) * .01, p[j + 1] + gauss(r) * .01, p[j + 2] + gauss(r) * .01, [c[j], c[j + 1], c[j + 2]]);
        }
        const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
        for (let i = 0; i < CORE * 3; i++) { const a = i % 3; if (p[i] < lo[a]) lo[a] = p[i]; if (p[i] > hi[a]) hi[a] = p[i]; }
        const mid = lo.map((v, a) => (v + hi[a]) / 2);
        let rad = 0;
        for (let i = 0; i < CORE * 3; i += 3) {
            p[i] -= mid[0]; p[i + 1] -= mid[1]; p[i + 2] -= mid[2];
            rad = Math.max(rad, Math.hypot(p[i], p[i + 2]));
        }
        const hx = (hi[0] - lo[0]) / 2, hy = Math.max(.01, (hi[1] - lo[1]) / 2);

        const bytes = new ArrayBuffer(COUNT * STRIDE), F = new Float32Array(bytes), B = new Uint8Array(bytes);
        const put = (to, x, y, z, cr, cg, cb) => {
            F[to * 4] = x; F[to * 4 + 1] = y; F[to * 4 + 2] = z;
            B[to * 16 + 12] = Math.min(255, cr * 127.5); B[to * 16 + 13] = Math.min(255, cg * 127.5); B[to * 16 + 14] = Math.min(255, cb * 127.5); B[to * 16 + 15] = 255;
        };
        const row = new Uint8Array(CORE), next = new Uint32Array(257);
        for (let i = 0; i < CORE; i++) { row[i] = clamp((.5 - p[i * 3 + 1] / hy / 2 + (r() - .5) * .13) * 256, 0, 255); next[row[i] + 1]++; }
        for (let k = 0; k < 256; k++) next[k + 1] += next[k];
        for (let i = 0; i < CORE; i++) { const k = i * 3; put(next[row[i]]++, p[k], p[k + 1], p[k + 2], c[k], c[k + 1], c[k + 2]); }
        for (let i = CORE; i < COUNT; i++) {
            const [x, y, z] = sphere(r), d = 3.4 + Math.pow(r(), .7) * 4.2, b = .2 + r() * .34;
            put(i, x * d * 1.5, y * d, z * d - 1.2, C.mist[0] * b, C.mist[1] * b, C.mist[2] * b);
        }
        return { bytes, rad, hx, hy };
    }
}

// ---------- canvas drawings sampled into points; black is left empty ----------
function layer(w, h, draw) {
    const cv = document.createElement('canvas');
    cv.width = w; cv.height = h;
    const g = cv.getContext('2d', { willReadFrequently: true });
    draw(g, w, h);
    const d = g.getImageData(0, 0, w, h).data;
    const pts = [];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const k = (y * w + x) * 4;
        if (d[k + 3] < 128 || d[k] + d[k + 1] + d[k + 2] < 60) continue;
        pts.push(x, y, d[k] / 255, d[k + 1] / 255, d[k + 2] / 255);
    }
    return { pts, w, h, n: pts.length / 5 };
}
// height: world height of the whole canvas; depth: thickness of the slab; ahead: how far in front it sits
function fromLayer(cl, L, height, depth, count = Infinity, bright = 1, ahead = 0) {
    if (!L.n) return;
    const s = height / L.h, P = L.pts;
    for (let i = 0; i < count && !cl.full; i++) {
        const k = Math.floor(cl.r() * L.n) * 5;
        cl.add((P[k] + cl.r() - L.w / 2) * s, -(P[k + 1] + cl.r() - L.h / 2) * s, (cl.r() - .5) * depth + ahead, [P[k + 2], P[k + 3], P[k + 4]], bright);
    }
}

// ---------- the shapes ----------
const assets = {};
const SHAPES = {
    // before anything: dust, which gathers into the first shape when the page opens
    void(cl) {
        while (!cl.full) { const [x, y, z] = sphere(cl.r), d = 2.6 + Math.pow(cl.r(), .6) * 5; cl.add(x * d * 1.4, y * d, z * d, C.mist, .3); }
    },

    // Intro: the logo, in its own colours
    logo(cl) {
        const L = layer(260, 360, (g, w, h) => g.drawImage(assets.logo, 0, 0, w, h));
        fromLayer(cl, L, 3.4, .5);
    },

    // What's broken: a wrench
    wrench(cl) {
        const path = new Path2D('M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z');
        const draw = (paint) => layer(360, 360, (g) => { g.scale(15, 15); paint(g); });
        const body = draw((g) => { const grd = g.createLinearGradient(21, 3, 4, 20); grd.addColorStop(0, '#FABB05'); grd.addColorStop(.55, '#FABB05'); grd.addColorStop(1, '#E94335'); g.fillStyle = grd; g.fill(path); });
        const rim = draw((g) => { g.strokeStyle = '#FFF1C9'; g.lineWidth = .42; g.lineJoin = 'round'; g.stroke(path); });
        const eye = draw((g) => { g.strokeStyle = '#FFF1C9'; g.lineWidth = .36; g.beginPath(); g.arc(5.6, 18.4, .95, 0, TAU); g.stroke(); });
        fromLayer(cl, rim, 3.4, .46, CORE * .4, .95);
        fromLayer(cl, eye, 3.4, .46, CORE * .06, .95);
        fromLayer(cl, body, 3.4, .46, Infinity, .62);
    },

    // AI: the new hire, in a tie
    robot(cl) {
        const draw = (paint) => layer(300, 300, (g) => { g.translate(30, 24); paint(g); });
        const head = draw((g) => { g.strokeStyle = '#EEF0FB'; g.lineWidth = 9; rrect(g, 46, 44, 148, 108, 36); g.stroke(); g.fillStyle = '#EEF0FB'; g.fillRect(116, 24, 8, 20); });
        const shell = draw((g) => { g.fillStyle = '#5B66B0'; rrect(g, 50, 48, 140, 100, 32); g.fill(); g.globalCompositeOperation = 'destination-out'; rrect(g, 64, 64, 112, 68, 22); g.fill(); });
        const bits = draw((g) => {
            g.fillStyle = '#FABB05'; g.beginPath(); g.arc(120, 15, 12, 0, TAU); g.fill();
            g.fillStyle = '#E94335'; rrect(g, 28, 76, 16, 44, 8); g.fill();
            g.fillStyle = '#34A851'; rrect(g, 196, 76, 16, 44, 8); g.fill();
        });
        const face = draw((g) => {
            g.fillStyle = '#9BE8FF'; rrect(g, 86, 78, 18, 28, 9); g.fill(); rrect(g, 136, 78, 18, 28, 9); g.fill();
            g.strokeStyle = '#9BE8FF'; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.moveTo(104, 116); g.quadraticCurveTo(120, 127, 136, 116); g.stroke();
        });
        const suit = draw((g) => { g.strokeStyle = '#8890C4'; g.lineWidth = 7; g.lineJoin = 'round'; g.beginPath(); g.moveTo(26, 252); g.bezierCurveTo(26, 196, 46, 166, 88, 166); g.lineTo(152, 166); g.bezierCurveTo(194, 166, 214, 196, 214, 252); g.stroke(); });
        const collar = draw((g) => { g.strokeStyle = '#EEF0FB'; g.lineWidth = 7; g.lineJoin = 'round'; g.beginPath(); g.moveTo(90, 168); g.lineTo(120, 196); g.lineTo(150, 168); g.stroke(); });
        const tie = draw((g) => { g.fillStyle = '#E94335'; g.beginPath(); g.moveTo(109, 196); g.lineTo(131, 196); g.lineTo(125, 210); g.lineTo(136, 246); g.lineTo(120, 258); g.lineTo(104, 246); g.lineTo(115, 210); g.closePath(); g.fill(); });
        fromLayer(cl, head, 3.6, .5, CORE * .27, .9);
        fromLayer(cl, shell, 3.6, .42, CORE * .16, .7);
        fromLayer(cl, bits, 3.6, .36, CORE * .12, 1);
        fromLayer(cl, face, 3.6, .05, CORE * .12, 1.25, .26);
        fromLayer(cl, tie, 3.6, .06, CORE * .11, 1.05, .2);
        fromLayer(cl, collar, 3.6, .12, CORE * .07, .9, .16);
        fromLayer(cl, suit, 3.6, .34, Infinity, .85);
    },

    // Uptime: a thousand lights, and one of them is out
    lights(cl) {
        const N = 10, step = .25, out = 9 * 100 + 8 * 10 + 9;        // near the top of the front edge
        const spot = (k, spread, c, b) => cl.add((Math.floor(k / 100) - 4.5) * step + gauss(cl.r) * spread, (Math.floor(k / 10) % 10 - 4.5) * step + gauss(cl.r) * spread, (k % 10 - 4.5) * step + gauss(cl.r) * spread, c, b);
        for (let i = 0; i < CORE * .012; i++) spot(out, .035, C.red, 1.7);
        for (let k = 0; !cl.full; k = (k + 1) % (N * N * N)) if (k !== out) spot(k, .012, k % 7 ? C.green : mixC(C.green, C.white, .5), .8);
    },

    // IT support: a laptop with a remote session on screen
    laptop(cl) {
        const W = 2.7, D = 1.75, y0 = -.62, Hs = 1.72, lean = .2;
        const scr = (u, v) => [u, y0 + v * Math.cos(lean), -D / 2 - v * Math.sin(lean)];
        const lens = [.55, .9, .5, .62, .58, .72, .45, .8, .3];
        while (!cl.full) {
            const p = cl.r();
            if (p < .13) { const [u, v] = perimeter(cl.r(), W, D); cl.add(u, y0, v, C.mist, .8); }
            else if (p < .42) {
                const row = Math.floor(cl.r() * 5), kw = .155, g = .03;
                const x = row === 4 ? (cl.r() - .5) * .9 : (Math.floor(cl.r() * 13) - 6) * (kw + g) + (cl.r() - .5) * kw;
                cl.add(x, y0 + .01, -D / 2 + .2 + row * (kw + g) + (cl.r() - .5) * kw, C.white, .42);
            } else if (p < .48) { const [u, v] = perimeter(cl.r(), .78, .5); cl.add(u, y0, D / 2 - .34 + v, C.mist, .7); }
            else if (p < .62) { const [u, v] = perimeter(cl.r(), W, Hs); const [x, y, z] = scr(u, Hs / 2 + v); cl.add(x, y, z, C.white, .85); }
            else {
                const line = Math.floor(cl.r() * lens.length);
                let u = -W / 2 + .2 + cl.r() * lens[line] * (W - .4), v = Hs - .3 - line * .14, c = C.white, b = .55;
                if (line === 0) { c = C.mist; b = .8; }
                if (line === 1 || line === 8) { c = C.green; b = 1; }
                if (line === 5) { u = -W / 2 + .2 + cl.r() * (W - .4) * .7; v += (cl.r() - .5) * .05; c = C.green; b = .9; }
                const [x, y, z] = scr(u, v);
                cl.add(x, y, z + .006, c, b);
            }
        }
    },

    // Data and automation: a loop that never stops, with packets riding it
    knot(cl) {
        const P = 2, Q = 3, s = .66, tube = .2;
        const f = (u) => { const r = Math.cos(Q * u) + 2.1; return [r * Math.cos(P * u) * s, r * Math.sin(P * u) * s, -Math.sin(Q * u) * s * 1.3]; };
        const grad = [C.green, C.blue, C.amber, C.red];
        while (!cl.full) {
            const packet = cl.r() < .07;
            let u = cl.r() * TAU;
            if (packet) u = (Math.floor(u / TAU * 14) + .5) / 14 * TAU + gauss(cl.r) * .02;
            const a = f(u), T = norm(sub(f(u + 1e-3), a)), N = norm(cross(T, [0, 0, 1])), B = cross(T, N);
            const th = cl.r() * TAU, rr = packet ? tube * .35 * Math.sqrt(cl.r()) : tube * (.92 + cl.r() * .1);
            const g = u / TAU * 4, c = mixC(grad[Math.floor(g) % 4], grad[(Math.floor(g) + 1) % 4], g % 1);
            cl.add(a[0] + (N[0] * Math.cos(th) + B[0] * Math.sin(th)) * rr, a[1] + (N[1] * Math.cos(th) + B[1] * Math.sin(th)) * rr,
                a[2] + (N[2] * Math.cos(th) + B[2] * Math.sin(th)) * rr, packet ? C.white : c, packet ? 1.4 : .72);
        }
    },

    // Dashboards: a 3D bar chart, with a trend line riding above it
    dash(cl) {
        const NX = 6, NZ = 3, s = .34, step = .54, hr = rng(5);
        const H = Array.from({ length: NZ }, (_, k) => Array.from({ length: NX }, (_, i) => .35 + (.5 + .5 * Math.sin(i * .9 + k * 1.3)) * 1.3 + hr() * .35));
        const cols = [C.blue, C.green, C.amber];
        const x0 = -(NX - 1) / 2 * step, z0 = -(NZ - 1) / 2 * step, base = -.9;
        const line = (u) => base + 2.05 + Math.sin(u * 4.2) * .16 + u * .3;
        while (!cl.full) {
            const p = cl.r();
            if (p < .1) {
                const along = cl.r() < .5, x = (cl.r() - .5) * 4, z = (cl.r() - .5) * 2.4;
                cl.add(along ? Math.round(x / .27) * .27 : x, base, along ? z : Math.round(z / .27) * .27, C.mist, .3);
            } else if (p < .84) {
                const i = Math.floor(cl.r() * NX), k = Math.floor(cl.r() * NZ), h = H[k][i];
                const cx = x0 + i * step, cz = z0 + k * step, edge = cl.r() < .5;
                const face = Math.floor(cl.r() * 5);
                let u = (cl.r() - .5) * s, v = cl.r() * h, w = (cl.r() - .5) * s;
                if (face === 4) { v = h; if (edge) { if (cl.r() < .5) u = Math.sign(u) * s / 2; else w = Math.sign(w) * s / 2; } }
                else {
                    const side = face < 2 ? 'x' : 'z', sign = face % 2 ? 1 : -1;
                    if (side === 'x') u = sign * s / 2; else w = sign * s / 2;
                    if (edge) { if (side === 'x') w = Math.sign(w) * s / 2; else u = Math.sign(u) * s / 2; }
                }
                cl.add(cx + u, base + v, cz + w, cols[k], edge ? 1.05 : .4);
            } else {
                const u = cl.r(), y = line(u);
                const dot = cl.r() < .25;
                const uu = dot ? Math.round(u * 8) / 8 : u;
                cl.add(-2.2 + uu * 4.4 + gauss(cl.r) * (dot ? .02 : .006), (dot ? line(uu) : y) + gauss(cl.r) * (dot ? .02 : .006), -.62 + gauss(cl.r) * .01, dot ? C.white : C.red, dot ? 1.4 : 1);
            }
        }
    },

    // Website hosting: the rack, with its status lights
    rack(cl) {
        const W = 1.5, H = 3.1, D = 1.15, U = .17, gap = .035;
        const spec = [[1, 'sw'], [1, 'patch'], [2, 'srv'], [1, 'srv'], [1, 'kvm'], [1, 'srv'], [1, 'srv'], [4, 'media'], [1, 'blank'], [2, 'ups']];
        let top = H / 2 - .16;
        const units = spec.map(([u, kind]) => { const h = u * U, unit = { kind, top, h }; top -= h + gap; return unit; });
        const total = units.reduce((s, u) => s + u.h, 0);
        const pickUnit = () => { let t = cl.r() * total; for (const u of units) { if ((t -= u.h) <= 0) return u; } return units[0]; };
        while (!cl.full) {
            const p = cl.r();
            if (p < .15) {
                const e = Math.floor(cl.r() * 12), t = cl.r() - .5, sx = e & 1 ? 1 : -1, sy = e & 2 ? 1 : -1;
                if (e < 4) cl.add(sx * W / 2, sy * H / 2, t * D, C.mist, .8);
                else if (e < 8) cl.add(sx * W / 2, t * H, sy * D / 2, C.mist, .8);
                else cl.add(t * W, sx * H / 2, sy * D / 2, C.mist, .8);
            } else if (p < .22) {
                cl.add((cl.r() < .5 ? -1 : 1) * W / 2, (cl.r() - .5) * H, (cl.r() - .5) * D, C.mist, .22);
            } else if (p < .93) {
                const u = pickUnit(), light = u.kind === 'srv' || u.kind === 'media' || u.kind === 'blank';
                cl.add((cl.r() - .5) * (W - .18), u.top - cl.r() * u.h, D / 2 - .04, light ? C.white : C.mist, light ? .6 : .3);
            } else {
                const u = units[Math.floor(cl.r() * units.length)];
                const col = u.kind === 'media' ? C.amber : u.kind === 'sw' || u.kind === 'patch' || u.kind === 'ups' ? C.green : cl.r() < .5 ? C.green : C.blue;
                const x = u.kind === 'sw' || u.kind === 'patch' ? -.5 + Math.floor(cl.r() * 15) * .07 : -.6 + Math.floor(cl.r() * 2) * .06;
                cl.add(x + gauss(cl.r) * .006, u.top - u.h / 2 + gauss(cl.r) * .006, D / 2 - .01, col, 1.6);
            }
        }
    },

    // Work: a curved wall of browser windows
    windows(cl) {
        const R = 3.6, w = 1.02, h = .66, gx = .16, gy = .2, spanX = 4 * w + 3 * gx;
        const acc = [C.red, C.amber, C.green, C.blue];
        const at = (col, row, u, v) => {
            const th = (-spanX / 2 + col * (w + gx) + w / 2 + u) / R;
            return [R * Math.sin(th), (1 - row) * (h + gy) + v, R * Math.cos(th) - R];
        };
        while (!cl.full) {
            const k = Math.floor(cl.r() * 12), col = k % 4, row = Math.floor(k / 4), a = acc[(col + row * 2) % 4];
            const p = cl.r();
            let u, v, c, b;
            if (p < .3) { [u, v] = perimeter(cl.r(), w, h); c = C.white; b = .85; }
            else if (p < .38) { u = (cl.r() - .5) * w; v = h / 2 - .075; c = C.mist; b = .9; }
            else if (p < .43) { const d = Math.floor(cl.r() * 3); u = -w / 2 + .07 + d * .055 + gauss(cl.r) * .008; v = h / 2 - .038 + gauss(cl.r) * .008; c = [C.red, C.amber, C.green][d]; b = 1.3; }
            else if (p < .74) { u = -w / 2 + .06 + cl.r() * w * .46; v = h / 2 - .14 - cl.r() * h * .5; c = a; b = .72; }
            else { const line = Math.floor(cl.r() * 5); u = w * .04 + cl.r() * w * (line ? .3 : .38); v = h / 2 - .16 - line * .075; c = line ? C.mist : C.white; b = line ? .55 : .95; }
            const [x, y, z] = at(col, row, u, v);
            cl.add(x, y, z + (cl.r() - .5) * .03, c, b);
        }
    },

    // Tools: a gear
    gear(cl) {
        const teeth = 12, Ro = 1.5, Rr = 1.22, Rh = .36, T = .42, holes = 6, Rc = .82, rh = .19;
        const prof = (th) => {
            let f = (th / TAU * teeth) % 1; if (f < 0) f += 1;
            if (f < .12) return Rr + (Ro - Rr) * f / .12;
            if (f < .42) return Ro;
            if (f < .54) return Ro - (Ro - Rr) * (f - .42) / .12;
            return Rr;
        };
        const solid = (x, y) => {
            const r = Math.hypot(x, y);
            if (r > prof(Math.atan2(y, x)) || r < Rh) return false;
            for (let k = 0; k < holes; k++) { const a = k / holes * TAU; if (Math.hypot(x - Rc * Math.cos(a), y - Rc * Math.sin(a)) < rh) return false; }
            return true;
        };
        const edge = mixC(C.blue, C.white, .45);
        while (!cl.full) {
            const p = cl.r();
            if (p < .58) { const x = (cl.r() - .5) * 2 * Ro, y = (cl.r() - .5) * 2 * Ro; if (solid(x, y)) cl.add(x, y, (cl.r() < .5 ? -1 : 1) * T / 2, C.blue, .62); }
            else if (p < .88) { const th = cl.r() * TAU, r = prof(th); cl.add(r * Math.cos(th), r * Math.sin(th), (cl.r() - .5) * T, edge, .95); }
            else if (p < .94) { const th = cl.r() * TAU; cl.add(Rh * Math.cos(th), Rh * Math.sin(th), (cl.r() - .5) * T, C.white, .9); }
            else { const a = Math.floor(cl.r() * holes) / holes * TAU, th = cl.r() * TAU; cl.add(Rc * Math.cos(a) + rh * Math.cos(th), Rc * Math.sin(a) + rh * Math.sin(th), (cl.r() - .5) * T, C.white, .75); }
        }
    },

    // How I work: three rings that only hold together as a set
    rings(cl) {
        const a = 1.45, b = .92;
        const ring = [(t) => [a * Math.cos(t), b * Math.sin(t), 0], (t) => [0, a * Math.cos(t), b * Math.sin(t)], (t) => [b * Math.sin(t), 0, a * Math.cos(t)]];
        const cols = [C.red, C.green, C.blue];
        while (!cl.full) {
            const k = Math.floor(cl.r() * 3), [x, y, z] = ring[k](cl.r() * TAU), [dx, dy, dz] = sphere(cl.r), rr = .075 * Math.cbrt(cl.r());
            cl.add(x + dx * rr, y + dy * rr, z + dz * rr, cols[k], .85);
        }
    },

    // Contact: a message, being typed
    chat(cl) {
        const W = 400, H = 320;
        const bubble = layer(W, H, (g) => {
            g.fillStyle = '#34A851'; rrect(g, 20, 20, 360, 220, 46); g.fill();
            g.beginPath(); g.moveTo(80, 230); g.lineTo(52, 300); g.lineTo(150, 236); g.closePath(); g.fill();
            g.fillStyle = '#000'; [130, 200, 270].forEach((x) => { g.beginPath(); g.arc(x, 130, 22, 0, TAU); g.fill(); });
        });
        const rim = layer(W, H, (g) => { g.strokeStyle = '#D9F2DF'; g.lineWidth = 5; rrect(g, 20, 20, 360, 220, 46); g.stroke(); });
        fromLayer(cl, rim, 2.7, .3, CORE * .2, .7);
        fromLayer(cl, bubble, 2.7, .3, Infinity, .85);
    },

    // ---------- the Jellyfin page ----------
    // Jellyfin: a TV with a play button in Jellyfin's colours
    play(cl) {
        const W = 420, H = 300;
        const frame = layer(W, H, (g) => {
            g.strokeStyle = '#EEF0FB'; g.lineWidth = 10; rrect(g, 10, 10, 400, 236, 18); g.stroke();
            g.fillStyle = '#8890C4'; g.fillRect(196, 252, 28, 24); rrect(g, 130, 276, 160, 12, 6); g.fill();
        });
        const tri = layer(W, H, (g) => {
            const grd = g.createLinearGradient(170, 70, 280, 190);
            grd.addColorStop(0, '#AA5CC3'); grd.addColorStop(1, '#00A4DC');
            g.fillStyle = grd; g.lineJoin = 'round'; g.lineWidth = 16; g.strokeStyle = grd;
            g.beginPath(); g.moveTo(184, 80); g.lineTo(184, 176); g.lineTo(266, 128); g.closePath(); g.fill(); g.stroke();
        });
        const glow = layer(W, H, (g) => { g.fillStyle = '#2B2474'; rrect(g, 22, 22, 376, 212, 10); g.fill(); });
        fromLayer(cl, frame, 2.6, .24, CORE * .34, .95);
        fromLayer(cl, tri, 2.6, .24, CORE * .4, 1.15);
        fromLayer(cl, glow, 2.6, .06, Infinity, .9);
    },

    // The ATEM controller: a multiview, with program in red
    multiview(cl) {
        const W = 400, H = 300;
        const pics = layer(W, H, (g) => {
            const r = rng(7);
            const screens = [[10, 10, 186, 105], [204, 10, 186, 105], [10, 123, 186, 105], [204, 123, 186, 105], [10, 238, 88, 50], [106, 238, 88, 50], [202, 238, 88, 50], [298, 238, 88, 50]];
            const hues = [['#2f5fd0', '#7a3fb0'], ['#b06a1c', '#4a2a7a'], ['#1d7a5a', '#203a8a'], ['#8a2f5a', '#2a4a9a']];
            screens.forEach(([x, y, w, h], i) => {
                const [a, b] = hues[i % 4], grd = g.createLinearGradient(x, y, x, y + h);
                grd.addColorStop(0, a); grd.addColorStop(1, b);
                g.fillStyle = grd; g.fillRect(x + 4, y + 4, w - 8, h - 8);
                g.fillStyle = 'rgba(238,240,251,.85)';
                g.beginPath(); g.arc(x + w * (.3 + r() * .4), y + h * .42, h * .16, 0, TAU); g.fill();
                g.fillRect(x + w * .2, y + h * .66, w * .6, h * .1);
            });
        });
        const frames = layer(W, H, (g) => {
            g.strokeStyle = '#EEF0FB'; g.lineWidth = 3;
            [[204, 10, 186, 105], [10, 123, 186, 105], [204, 123, 186, 105], [10, 238, 88, 50], [106, 238, 88, 50], [202, 238, 88, 50], [298, 238, 88, 50]].forEach(([x, y, w, h]) => g.strokeRect(x, y, w, h));
            g.strokeStyle = '#E94335'; g.lineWidth = 8; g.strokeRect(10, 10, 186, 105);
        });
        fromLayer(cl, frames, 2.9, .12, CORE * .45, 1);
        fromLayer(cl, pics, 2.9, .12, Infinity, .6);
    },

    // Smart TV setup: the Quick Connect code on the TV
    code(cl) {
        const W = 480, H = 280;
        const frame = layer(W, H, (g) => {
            g.strokeStyle = '#FABB05'; g.lineWidth = 8; rrect(g, 8, 8, W - 16, 230, 16); g.stroke();
            g.fillStyle = '#8890C4'; g.fillRect(226, 240, 28, 20); rrect(g, 160, 260, 160, 10, 5); g.fill();
        });
        const label = layer(W, H, (g) => { g.fillStyle = '#AAB1DA'; g.font = '600 26px "Instrument Sans", sans-serif'; g.textAlign = 'center'; g.fillText('Quick Connect', W / 2, 62); });
        const digits = layer(W, H, (g) => { g.fillStyle = '#EEF0FB'; g.font = '700 84px Unbounded, "Arial Black", sans-serif'; g.textAlign = 'center'; g.fillText('482 913', W / 2, 166); });
        fromLayer(cl, frame, 2.6, .16, CORE * .3, .9);
        fromLayer(cl, label, 2.6, .08, CORE * .1, .9);
        fromLayer(cl, digits, 2.6, .2, Infinity, 1.05);
    },

};

// ---------- the shader ----------
const VERT = `
uniform float uMix, uTime, uBurst, uSize, uScaleP, uRepel, uPulse, uWobble, uDist;
uniform vec3 uRayD, uRayDLag, uPulseO;
uniform mat3 uTurn;
uniform vec4 uView;
attribute vec3 aFrom, aTo, aDir;
attribute vec4 aColFrom, aColTo, aRand;
varying vec3 vColor;
varying float vAlpha;

float hash(vec3 p, float s) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719)) + s * 17.13) * 43758.5453); }

void main() {
    // each point sets off a little after the one above it, so a morph sweeps down the shape
    float t = clamp((uMix - aRand.x * .42) / .58, 0., 1.);
    t = t * t * (3. - 2. * t);
    vec3 p = mix(aFrom, aTo, t);
    float mid = sin(t * 3.14159265);
    p += aDir * mid * uBurst * (.35 + aRand.y);
    float ang = mid * uBurst * (aRand.z - .5) * 2.4;
    p.xz = vec2(cos(ang) * p.x - sin(ang) * p.z, sin(ang) * p.x + cos(ang) * p.z);
    float ph = aRand.z * 6.2831853;
    p += uWobble * .022 * vec3(sin(uTime * .8 + ph + p.y * 1.7), sin(uTime * .9 + ph * 1.3 + p.x * 1.9), cos(uTime * .7 + ph + p.z * 1.5));

    vec3 world = uTurn * p;
    // the pointer: points near it drift aside, each in its own time and by its own amount. About one in five
    // can't make up its mind: it drifts out to the edge, bounces back in, and drifts out again, unsure whether
    // to follow where the pointer is or where it just was
    float h1 = hash(aRand.yzw, 1.), h2 = hash(aRand.yzw, 2.), h3 = hash(aRand.yzw, 3.), h4 = hash(aRand.yzw, 4.), h5 = hash(aRand.yzw, 5.);
    float lost = step(h2, .2);
    float bounce = mix(.5, 1. - abs(sin(uTime * (.45 + h3 * .7) + ph * 2.)), uWobble);
    float follow = mix(h4, .5 + .5 * sin(uTime * (.3 + h1 * .4) + ph), lost);
    vec3 rd = normalize(mix(uRayD, uRayDLag, follow));
    vec3 v = world - vec3(0., 0., uDist);
    vec3 off = v - rd * dot(v, rd);
    float dist = length(off);
    float reach = .6 + h1 * .35;
    float fall = exp(-dist * dist / (reach * reach));
    float join = smoothstep(h5 * .55, h5 * .55 + .45, uRepel);
    float strength = mix((.5 + .5 * h3) * (1. + uWobble * .12 * sin(uTime * .7 + ph * 3.)), .15 + bounce, lost);
    float push = join * fall * strength;
    vec3 side = off / max(dist, 1e-4);
    world += side * push * .6;
    world += cross(rd, side) * join * fall * lost * uWobble * .12 * sin(uTime * .8 + ph * 5.);
    // a click: a shell of light expanding from where it landed
    float pd = distance(world, uPulseO);
    float ring = (pd - uPulse * 5.5) * 3.;
    float shell = exp(-ring * ring) * (1. - uPulse);
    world += (world - uPulseO) / max(pd, 1e-4) * shell * .22;

    float depth = max(.05, uDist - world.z);
    gl_Position = vec4(world.xy * uView.xy + uView.zw * depth, 0., depth);
    float sparkle = step(.986, aRand.w);
    float size = uSize * (.55 + aRand.y * .8 + sparkle * 1.5) * (1. + push * 1.4 + shell * 1.2);
    gl_PointSize = clamp(size * uScaleP / depth, 1., 48.);
    float tw = .8 + .2 * sin(uTime * (1.4 + aRand.w * 2.2) + ph * 3.);
    vColor = mix(aColFrom.rgb, aColTo.rgb, t) * 2. * (uWobble > .5 ? tw : .9) + vec3(push * .35 + shell * .45);
    vAlpha = clamp(1.25 - (depth - uDist) * .16, .3, 1.);
}`;
const FRAG = `
precision mediump float;
varying vec3 vColor;
varying float vAlpha;
void main() {
    vec2 c = gl_PointCoord - .5;
    float a = 1. - dot(c, c) * 4.;
    if (a <= 0.) discard;
    gl_FragColor = vec4(vColor, a * a * a * vAlpha);
}`;
const ATTRS = ['aFrom', 'aColFrom', 'aTo', 'aColTo', 'aRand', 'aDir'];

// ---------- the graphics card ----------
let gl = null, U = {}, clouds = {}, drawn = '';
function setup() {
    const part = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
    const prog = gl.createProgram();
    gl.attachShader(prog, part(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, part(gl.FRAGMENT_SHADER, FRAG));
    ATTRS.forEach((name, i) => gl.bindAttribLocation(prog, i, name));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog) || 'the shader did not link');
    gl.useProgram(prog);
    U = {};
    for (let i = gl.getProgramParameter(prog, gl.ACTIVE_UNIFORMS) - 1; i >= 0; i--) { const { name } = gl.getActiveUniform(prog, i); U[name] = gl.getUniformLocation(prog, name); }

    // what makes every point its own: when it sets off, how big it is, and which way it strays
    const own = new ArrayBuffer(COUNT * 12), rand = new Uint16Array(own), dir = new Int8Array(own), r = rng(42);
    for (let i = 0; i < COUNT; i++) {
        const [x, y, z] = sphere(r);
        const delay = i < CORE ? (i / CORE) * .78 + r() * .22 : r();
        rand.set([delay * 65535, r() * 65535, r() * 65535, r() * 65535], i * 6);
        dir.set([x * 127, y * 89, z * 127], i * 12 + 8);
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, own, gl.STATIC_DRAW);
    gl.vertexAttribPointer(4, 4, gl.UNSIGNED_SHORT, true, 12, 0);
    gl.vertexAttribPointer(5, 3, gl.BYTE, true, 12, 8);
    ATTRS.forEach((_, i) => gl.enableVertexAttribArray(i));

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
    gl.clearColor(0, 0, 0, 0);
    clouds = {}; drawn = '';
    gl.uniform1f(U.uBurst, reduced ? 0 : phoneMQ.matches ? .55 : .85);
    gl.uniform1f(U.uSize, phoneMQ.matches ? .037 : .0265);
    gl.uniform1f(U.uWobble, reduced ? 0 : 1);
}
function cloud(name) {
    if (!clouds[name]) {
        const cl = new Cloud(name.length * 977 + name.charCodeAt(0) * 31);
        SHAPES[name](cl);
        const { bytes, rad, hx, hy } = cl.finish(), buffer = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
        gl.bufferData(gl.ARRAY_BUFFER, bytes, gl.STATIC_DRAW);
        // phones keep a few of the points, to work out when a shape is out from under the sheet above it
        let few = null;
        if (phoneMQ.matches) {
            const F = new Float32Array(bytes), step = 11;
            few = new Float32Array(Math.floor(CORE / step) * 3);
            for (let i = 0; i < few.length / 3; i++) few.set(F.subarray(i * step * 4, i * step * 4 + 3), i * 3);
        }
        clouds[name] = { buffer, rad, hx, hy, few };
    }
    return clouds[name];
}
// the pair of shapes being blended
function setPair(a, b) {
    const key = `${a} ${b}`;
    if (key === drawn) return;
    const A = cloud(a).buffer, B = cloud(b).buffer;
    [[A, 0, 1], [B, 2, 3]].forEach(([buffer, pos, col]) => {
        gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
        gl.vertexAttribPointer(pos, 3, gl.FLOAT, false, STRIDE, 0);
        gl.vertexAttribPointer(col, 4, gl.UNSIGNED_BYTE, true, STRIDE, 12);
    });
    drawn = key;
}

// ---------- start ----------
async function start() {
    gl = canvas.getContext('webgl', { alpha: true, antialias: false, depth: false, stencil: false });
    if (!gl) throw new Error('no WebGL here');
    const scenes = window.Site ? window.Site.scenes : [];
    const shapeAt = (i) => SHAPE_OF[scenes[clamp(i, 0, scenes.length - 1)]?.dataset.stage] || 'logo';
    if (scenes.some((_, i) => shapeAt(i) === 'logo')) {
        const img = new Image();
        img.src = 'logo.svg';
        await img.decode();
        assets.logo = img;
    }
    setup();

    // ---------- layout: where the shape sits and how big ----------
    let W = 1, H = 1, ratio = 1, sharpest = 1.5, mobile = phoneMQ.matches, headH = 66, win = 0;
    let copyRight = [];
    const fitDist = (shape, frame) => {
        const cl = cloud(shape), pose = POSE[shape];
        return Math.max(cl.hy * H / (frame.fh * pose.fill), Math.max(cl.rad, cl.hx) * H / (frame.fw * pose.fill)) / HALF;
    };
    // the free part of the screen beside section i's text
    const frameFor = (i) => {
        if (mobile) return { cx: W / 2, cy: headH + win / 2, fw: W - 36, fh: Math.max(120, win - 28) };
        const right = Math.min(W * .6, copyRight[i] || W * .45);
        const cx = clamp((right + W) / 2 + 10, W * .62, W * .76);
        return { cx, cy: headH + (H - headH) / 2, fw: Math.min(W - right - 60, 2 * (W - cx) - 40), fh: H - headH - 110 };
    };
    function measure() {
        mobile = phoneMQ.matches;
        headH = header ? header.offsetHeight : 66;
        win = mobile ? (parseFloat(getComputedStyle(scenes[1] || document.body).paddingTop) || innerHeight * .46) : 0;
        copyRight = scenes.map((s) => { const c = s.querySelector('.copy'); return c ? c.getBoundingClientRect().right : 0; });
        measureSheets();
    }
    function layout() {
        W = canvas.clientWidth || innerWidth; H = canvas.clientHeight || innerHeight;
        ratio = Math.min(devicePixelRatio || 1, sharpest);
        // setting a canvas's size wipes its picture and remakes its buffer, even when the size is the one it has, so
        // only when it changes: a phone's address bar coming and going on every change of scroll direction doesn't
        const w = Math.floor(W * ratio), h = Math.floor(H * ratio);
        if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); }
        // the shapes' quarter lines hold until the frame changes size, which a phone's address bar doesn't do
        const sig = `${W} ${H} ${headH} ${win}`;
        if (sig !== quarterFor) { quarter = {}; quarterFor = sig; }
        wake();
    }

    // ---------- on a phone, stop drawing while a section's sheet covers the window ----------
    let sheets = [], bandBottom = 0, covered = false;
    function measureSheets() {
        const y = scrollY;
        sheets = scenes.map((s) => { const r = s.querySelector('.copy')?.getBoundingClientRect(); return r ? [r.top + y, r.bottom + y] : [0, 0]; });
        // the stage is pinned to the top, so where it ends only moves with the layout, not with every scroll
        bandBottom = Math.min(stageEl.getBoundingClientRect().bottom, innerHeight);
    }
    function checkCovered(y, i) {
        let c = false;
        if (mobile) {
            for (let k = Math.max(0, i - 1); k <= Math.min(scenes.length - 1, i + 1); k++) {
                if (sheets[k] && sheets[k][0] <= y + headH && sheets[k][1] >= y + bandBottom) c = true;
            }
        }
        if (c !== covered) {
            covered = c;
            stageEl.style.visibility = c ? 'hidden' : '';
            if (!c) wake();
        }
    }

    // ---------- on a phone, a shape shows only through the window above each section's sheet, so the morph into
    // the next shape waits until three quarters of the current one is out from under the sheet above, then plays
    // out as you scroll, finishing as the window lines up under the header ----------
    // where the sheet's edge leaves that much of a shape's points below it, px down the screen, with a little to
    // spare: taken as the shape turns, at its highest, so it holds whichever way the shape is facing
    let quarter = {}, quarterFor = '';
    function shapeQuarter(shape) {
        const f = frameFor(0), pose = POSE[shape];
        if (!clouds[shape] || !clouds[shape].few) return f.cy - f.fh * pose.fill / 4;     // near enough until the shape is built
        if (quarter[shape] == null) {
            const P = clouds[shape].few, D = fitDist(shape, f), px = H / (2 * D * HALF);
            const ct = Math.cos(pose.tilt), st = Math.sin(pose.tilt), n = P.length / 3, ys = new Float32Array(n);
            let q = Infinity;
            for (let a = 0; a < 16; a++) {
                const ca = Math.cos(a * TAU / 16), sa = Math.sin(a * TAU / 16);
                for (let j = 0; j < n; j++) {
                    const y = P[j * 3 + 1], z = P[j * 3 + 2] * ca - P[j * 3] * sa;         // turned about its upright, then tipped toward you
                    ys[j] = f.cy - (y * ct - z * st) * px * D / (D - (y * st + z * ct));
                }
                ys.sort();
                q = Math.min(q, ys[Math.floor(n * .22)]);
            }
            quarter[shape] = q;
        }
        return quarter[shape];
    }
    function phoneStage(y) {
        const tops = window.Site.tops;
        let s = 0;
        for (let k = 1; k < scenes.length; k++) {
            const top = tops[k] - y;                     // the top of section k's window: the sheet above ends here
            if (top <= headH) { s = k; continue; }       // that window is open: its morph is done
            const from = shapeQuarter(shapeAt(k - 1));   // three quarters of the shape is below it
            if (!(top <= from)) break;
            s = k - 1 + Math.min(1, (from - top) / Math.max(1, from - headH));
        }
        return s;
    }

    // ---------- scroll ----------
    let sTarget = 0, sCur = -1;
    window.addEventListener('site:frame', (e) => {
        const d = e.detail;
        sTarget = mobile ? phoneStage(d.y) : d.i + d.t;
        if (progressEl) progressEl.style.transform = `scaleX(${d.progress.toFixed(4)})`;
        checkCovered(d.y, d.i);
        wake();
    });
    window.addEventListener('site:measure', () => { measure(); layout(); });

    // ---------- pointer: part the cloud, drag to turn it, click to pulse ----------
    let px = -1, py = -1, repel = 0, repelTarget = 0, lastActive = performance.now();
    let sx = -1, sy = -1, lx = -1, ly = -1;     // where the cloud feels the pointer: close behind it, and further back
    let dragging = false, dragMoved = false, downX = 0, downY = 0, lastX = 0, yawVel = 0, pitchDrag = 0, pulseStart = -1;
    const parallax = { x: 0, y: 0 };
    const free = (el) => !el.closest('.copy, a, button, input, textarea, select, label, iframe, .site-head, .modal, [data-design-switcher]');
    const hideHint = () => { if (hint) hint.classList.add('gone'); };
    // the line of sight through a spot on the screen, one step deep
    const rayAt = (x, y) => {
        const rc = canvas.getBoundingClientRect();
        return [((x - rc.left - frameCx) * 2 / rc.height) * HALF, ((frameCy - (y - rc.top)) * 2 / rc.height) * HALF, -1];
    };

    let tapAt = 0, tapX = 0, tapY = 0;
    window.addEventListener('pointermove', (e) => {
        px = e.clientX; py = e.clientY;
        repelTarget = 1;
        parallax.x = (px / innerWidth) * 2 - 1;
        parallax.y = (py / innerHeight) * 2 - 1;
        if (dragging) {
            const dx = e.clientX - lastX;
            if (Math.abs(e.clientX - downX) + Math.abs(e.clientY - downY) > 5) dragMoved = true;
            if (dragMoved) { yawVel = dx * .0065 * 60; yaw += dx * .0065; pitchDrag = clamp(pitchDrag + e.movementY * .004, -.5, .5); }
            lastX = e.clientX;
        }
        wake();
    }, { passive: true });
    document.addEventListener('mouseout', (e) => { if (!e.relatedTarget) { repelTarget = 0; wake(); } });
    window.addEventListener('blur', () => { repelTarget = 0; });
    window.addEventListener('pointerdown', (e) => {
        if (e.button !== 0 || !free(e.target)) return;
        px = e.clientX; py = e.clientY;
        if (e.pointerType === 'mouse') {
            dragging = true; dragMoved = false; downX = lastX = e.clientX; downY = e.clientY; yawVel = 0;
            root.classList.add('dragging');
            e.preventDefault();
        } else {
            // a touch pulses only if it lifts again without scrolling
            tapAt = performance.now(); tapX = e.clientX; tapY = e.clientY;
        }
        wake();
    });
    window.addEventListener('pointerup', (e) => {
        if (!dragging) {
            if (e.pointerType !== 'mouse') {
                if (tapAt && performance.now() - tapAt < 450 && Math.hypot(e.clientX - tapX, e.clientY - tapY) < 10) pulseAt(e.clientX, e.clientY);
                tapAt = 0;
                repelTarget = 0;
                wake();
            }
            return;
        }
        dragging = false;
        root.classList.remove('dragging');
        if (!dragMoved) pulseAt(e.clientX, e.clientY); else hideHint();
        wake();
    });
    window.addEventListener('pointercancel', () => { tapAt = 0; repelTarget = 0; dragging = false; root.classList.remove('dragging'); });
    function pulseAt(x, y) {
        const [dx, dy] = rayAt(x, y);
        gl.uniform3f(U.uPulseO, dx * dist, dy * dist, 0);
        pulseStart = time;
        hideHint();
    }

    // ---------- the loop: runs while anything moves, then holds still ----------
    let raf = 0, last = 0, time = 0, yaw = 0, rollAngle = 0, intro = reduced ? 1 : 0, busy = true;
    let dist = 8, frameCx = 0, frameCy = 0, tilt = 0, lost = false;
    let frames = 0, slow = 0;
    function wake() {
        lastActive = performance.now();
        busy = true;
        if (!raf && !lost && !document.hidden && !covered) { last = performance.now(); raf = requestAnimationFrame(tick); }
    }
    function tick(now) {
        raf = 0;
        if (lost) return;
        // nobody is scrolling or pointing: the slow drift looks the same at half the frames
        if (!busy && now - last < 30) { raf = requestAnimationFrame(tick); return; }
        const dt = clamp((now - last) / 1000, 0, .05);
        last = now;
        time += dt;

        // where the page is: section i, and m of the way to the next one
        if (sCur < 0) sCur = sTarget;
        sCur += (sTarget - sCur) * (1 - Math.exp(-dt * 6));
        if (Math.abs(sTarget - sCur) < 1e-4) sCur = sTarget;
        let i = Math.min(Math.floor(sCur), scenes.length - 1), m = Math.min(1, sCur - i), a, b;
        if (intro < 1) {
            // the opening: dust gathers into the shape of whichever section the page opened on
            intro = Math.min(1, intro + dt / 2.4);
            i = Math.round(sCur); m = 0; a = b = shapeAt(i);
            setPair('void', a);
            gl.uniform1f(U.uMix, intro);
        } else {
            // the points always travel from one shape to the next as you scroll, so the move is yours and stops when you
            // do; with reduced motion they go straight there, without the burst, the swirl or the idle drift
            a = shapeAt(i); b = shapeAt(i + 1);
            setPair(a, b);
            gl.uniform1f(U.uMix, m);
        }
        const mm = m * m * (3 - 2 * m);

        // pose: spin, or sway about facing you
        const pa = POSE[a], pb = POSE[b], lead = mm < .5 ? pa : pb;
        if (!dragging) {
            yaw += yawVel * dt;
            yawVel *= Math.exp(-dt * 2.6);
            if (Math.abs(yawVel) < .02) {
                if (lead.spin && !reduced) yaw += lead.spin * dt;
                else {
                    const goal = Math.round(yaw / TAU) * TAU + (reduced ? 0 : (lead.amp || 0) * Math.sin(time * .32));
                    yaw += (goal - yaw) * (1 - Math.exp(-dt * 1.4));
                }
            }
            pitchDrag *= Math.exp(-dt * 1.8);
        }
        const tiltGoal = pa.tilt + (pb.tilt - pa.tilt) * mm + pitchDrag + parallax.y * .06;
        tilt += (tiltGoal - tilt) * (1 - Math.exp(-dt * 4));
        // only the gear turns on its axle; every other shape settles back upright
        if (lead.roll && !reduced) rollAngle += lead.roll * dt;
        else rollAngle += (Math.round(rollAngle / TAU) * TAU - rollAngle) * (1 - Math.exp(-dt * 2.5));
        const turn = yaw + parallax.x * .08;
        const ca = Math.cos(tilt), sa = Math.sin(tilt), cb = Math.cos(turn), sb = Math.sin(turn), cg = Math.cos(rollAngle), sg = Math.sin(rollAngle);
        gl.uniformMatrix3fv(U.uTurn, false, [cb * cg, ca * sg + sa * sb * cg, sa * sg - ca * sb * cg, -cb * sg, ca * cg - sa * sb * sg, sa * cg + ca * sb * sg, sb, -sa * cb, ca * cb]);

        // frame and distance, blended between the two sections
        const fa = frameFor(i), fb = frameFor(Math.min(i + 1, scenes.length - 1));
        dist = fitDist(a, fa) * (1 - mm) + fitDist(b, fb) * mm;
        frameCx = fa.cx + (fb.cx - fa.cx) * mm;
        frameCy = fa.cy + (fb.cy - fa.cy) * mm;
        gl.uniform4f(U.uView, H / (HALF * W), 1 / HALF, 2 * frameCx / W - 1, 1 - 2 * frameCy / H);
        gl.uniform1f(U.uScaleP, ratio * H / (2 * HALF));
        gl.uniform1f(U.uDist, dist);
        gl.uniform1f(U.uTime, time);

        // the pointer's lines of sight, recomputed as the view moves; the cloud parts slowly and trails the pointer
        if (px >= 0) {
            if (sx < 0 || repel < .02) { sx = lx = px; sy = ly = py; }
            const kf = 1 - Math.exp(-dt * 4), ks = 1 - Math.exp(-dt * 1.5);
            sx += (px - sx) * kf; sy += (py - sy) * kf;
            lx += (px - lx) * ks; ly += (py - ly) * ks;
            gl.uniform3fv(U.uRayD, norm(rayAt(sx, sy)));
            gl.uniform3fv(U.uRayDLag, norm(rayAt(lx, ly)));
        } else {
            gl.uniform3f(U.uRayD, 0, 0, -1);
            gl.uniform3f(U.uRayDLag, 0, 0, -1);
        }
        repel += (repelTarget - repel) * (1 - Math.exp(-dt * (repelTarget > repel ? 1.6 : 1.2)));
        const pulse = pulseStart < 0 ? 1 : Math.min(1, (time - pulseStart) / 1.5);
        gl.uniform1f(U.uRepel, repel);
        gl.uniform1f(U.uPulse, pulse);

        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.drawArrays(gl.POINTS, 0, COUNT);

        // a machine that can't keep up gets a softer picture instead of a jerky one
        if (busy && sharpest > 1 && ++frames > 12) { if (dt > .034) slow++; if (frames > 72) { if (slow > 36) { sharpest = 1; layout(); } frames = slow = 0; } }

        busy = intro < 1 || Math.abs(sTarget - sCur) > 1e-4 || Math.abs(repelTarget - repel) > .01 || (px >= 0 && Math.abs(lx - px) + Math.abs(ly - py) > .5) || pulse < 1 || dragging || Math.abs(yawVel) > .02;
        if (busy || (!reduced && now - lastActive < HOLD_MS)) raf = requestAnimationFrame(tick);
    }
    document.addEventListener('visibilitychange', () => { if (document.hidden) { cancelAnimationFrame(raf); raf = 0; } else wake(); });
    // site.js measures on resize and sends site:measure; without it, measure here
    if (!window.Site) window.addEventListener('resize', () => { measure(); layout(); });
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); root.classList.add('no-stage'); lost = true; });
    canvas.addEventListener('webglcontextrestored', () => { setup(); gl.viewport(0, 0, canvas.width, canvas.height); root.classList.remove('no-stage'); lost = false; wake(); });

    measure();
    layout();
    if (window.Site) window.Site.update();
    wake();

    // build the shapes this page uses while the browser is idle, nearest section first (the next one before the
    // previous one), so a morph never stops to build its shape. It's one at a time, in a pause in the scrolling; it
    // waits for one at most a second, so it's ready before its morph. Safari has no requestIdleCallback, so there
    // it's a timer
    const here = Math.max(0, window.Site ? window.Site.index : 0);
    const near = scenes.map((_, k) => k).sort((x, y) => Math.abs(x - here) - Math.abs(y - here) || y - x);
    const queue = [...new Set(near.map(shapeAt))].filter((k) => k !== 'code' && !clouds[k]);
    const later = window.requestIdleCallback ? (f) => requestIdleCallback(f, { timeout: 500 }) : (f) => setTimeout(f, 50);
    let scrolled = 0, waiting = performance.now();
    window.addEventListener('scroll', () => { scrolled = performance.now(); }, { passive: true });
    const work = () => {
        const now = performance.now();
        if (intro >= 1 && (now - scrolled > 150 || now - waiting > 1000)) {
            const k = queue.shift();
            if (k && !lost) { cloud(k); if (mobile) shapeQuarter(k); }
            waiting = performance.now();
        }
        if (queue.length) later(work);
    };
    later(work);
    // the Quick Connect code needs its typeface first
    if (scenes.some((_, i) => shapeAt(i) === 'code')) document.fonts.load('700 84px Unbounded').catch(() => {}).then(() => { queue.push('code'); if (queue.length === 1) later(work); });
}

// the words come first: the stage waits until they are on the screen
if (canvas) requestAnimationFrame(() => setTimeout(() => start().catch((err) => {
    console.warn('The stage is off:', err);
    root.classList.add('no-stage');
}), 0));
