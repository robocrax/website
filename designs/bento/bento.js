/* bento.js: the Bento design's motion and its island, after the bento transitions in Apple's keynotes.
   On a desktop every box opens on its lead tile, zoomed in to fill the screen. Scroll, and the tile shrinks into its
   place while the others slide in from beyond it, each from its own side. Scroll again, and the whole box slides up
   and away as the next box's lead tile, zoomed in, comes up with it. It all follows the scroll, so it plays backwards
   too; with a mouse or trackpad, a scroll that stops partway finishes in the direction you were going, so one notch
   of the wheel is one step.
   On phones and tablets the boxes are one plain mosaic: no zoom, nothing pinned, nothing moved by script.
   The island at the top is the site's progress bar, one dot per section. The one you're in is a bar that fills as you
   read it. Opening it shows a map of every section. site.js does the rest. */
(() => {
    'use strict';
    const root = document.documentElement, Site = window.Site;
    const secs = [...document.querySelectorAll('main > .bs')];
    if (!secs.length) return;
    const wide = matchMedia('(min-width: 1024px)');
    const mouse = matchMedia('(hover: hover) and (pointer: fine)');
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');

    // a box is current once it covers half the screen
    Site.probe = () => window.innerHeight * .5;

    // ---------- where everything sits, before any motion is applied ----------
    // Each section is its box, then a stretch of scrolling (its ::after) during which the box holds still under the
    // island while its lead tile zooms out: a box's zoom runs from its top to top + z.
    let V = window.innerHeight, W = root.clientWidth, boxes = [], zoomed = false;
    const docTop = (el) => { let y = 0; for (let e = el; e; e = e.offsetParent) y += e.offsetTop; return y; };
    const inSlide = (el, slide) => {
        let x = 0, y = 0;
        for (let e = el; e && e !== slide; e = e.offsetParent) { x += e.offsetLeft; y += e.offsetTop; }
        return { x, y };
    };
    // put every tile back exactly as the stylesheet has it
    function flat() {
        zoomed = false;
        document.querySelectorAll('main .tile').forEach((t) => { t.style.transform = t.style.opacity = ''; t.classList.remove('zooming', 'away', 'moving'); });
        document.querySelectorAll('.zoom-bg').forEach((b) => b.remove());
    }
    function measure() {
        V = window.innerHeight;
        W = root.clientWidth;
        root.classList.toggle('deck', wide.matches && mouse.matches && V >= 600);
        if (!wide.matches) {
            if (zoomed) flat();
            boxes = secs.map((sec) => ({ sec, top: docTop(sec), h: sec.offsetHeight, z: 0 }));
            island(window.scrollY);
            return;
        }
        zoomed = true;
        const R = parseFloat(getComputedStyle(root).getPropertyValue('--r')) || 28;
        boxes = secs.map((sec) => {
            const slide = sec.querySelector('.slide');
            const h = slide.offsetHeight;
            const all = [...slide.querySelectorAll('.tile')];
            const el = slide.querySelector('.lead') || all[0];
            el.classList.remove('zooming');
            const L = { el, ...inSlide(el, slide), w: el.offsetWidth, h: el.offsetHeight, R, s: null };
            // zoomed in, its words are as big as fits on the screen under the island, and never smaller than they are
            const top = parseFloat(getComputedStyle(slide).paddingTop) || 76, side = Math.max(16, W * .05);
            L.big = Math.max(1, Math.min(1.7, (W - 2 * side) / L.w, (V - top - side * .6) / L.h));
            L.bx = (W - L.w * L.big) / 2;
            L.by = top + (V - top - side * .6 - L.h * L.big) / 2;
            // its background is drawn on a card of its own, which can fill the screen while the words keep their shape
            let bg = slide.querySelector(':scope > .zoom-bg');
            if (!bg) {
                bg = document.createElement('div');
                bg.className = 'zoom-bg';
                bg.setAttribute('aria-hidden', 'true');
                slide.prepend(bg);
            }
            Object.assign(bg.style, { left: `${L.x}px`, top: `${L.y}px`, width: `${L.w}px`, height: `${L.h}px`, backgroundColor: getComputedStyle(el).backgroundColor });
            L.bg = bg;
            const cx = L.x + L.w / 2, cy = L.y + L.h / 2;
            const others = all.filter((t) => t !== el).map((t) => {
                const at = inSlide(t, slide), w = t.offsetWidth, th = t.offsetHeight;
                // the tiles on screen when the zoom ends slide in from beyond the lead; in a box taller than the
                // screen, the ones further down rise in as you scroll to them
                const zoomIn = at.y < V * .85;
                let dx = at.x + w / 2 - cx, dy = at.y + th / 2 - cy;
                const d = Math.hypot(dx, dy) || 1;
                dx /= d; dy /= d;
                return { el: t, y: at.y, h: th, dx, dy, d, zoomIn, rank: 0, s: null };
            });
            // the nearest tiles land first
            const near = others.filter((t) => t.zoomIn).sort((a, b) => a.d - b.d);
            near.forEach((t, k) => { t.rank = near.length > 1 ? k / (near.length - 1) : 0; });
            // s: null, so the next frame writes every style afresh, whatever an earlier measure left
            return { sec, slide, top: docTop(sec), h, z: sec.offsetHeight - h, lead: L, others };
        });
        frame();
    }

    // ---------- every frame: only the boxes on screen, and only what changed ----------
    const clamp = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
    const out = (t) => 1 - (1 - t) * (1 - t) * (1 - t);
    const inOut = (t) => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
    const lerp = (a, b, t) => a + (b - a) * t;
    function frame() {
        const y = window.scrollY;
        if (zoomed) for (const b of boxes) {
            if (b.top - y > V || b.top + b.z + b.h - y < 0) continue;
            // how far this box's zoom has gone
            const p = b.z > 0 ? clamp((y - b.top) / b.z) : 1;

            // the lead tile shrinks first...
            const L = b.lead, zc = inOut(clamp(p / .72));
            const ls = zc >= 1 ? '' : zc.toFixed(4);
            if (ls !== L.s) {
                L.s = ls;
                if (zc >= 1) {
                    L.el.style.transform = '';
                    L.el.classList.remove('zooming');
                    L.bg.style.display = 'none';
                } else {
                    // the words: one scale, so they keep their shape, from the middle of the screen to their place
                    L.el.classList.add('zooming');
                    L.el.style.transform = `translate(${lerp(L.bx - L.x, 0, zc).toFixed(1)}px, ${lerp(L.by - L.y, 0, zc).toFixed(1)}px) scale(${lerp(L.big, 1, zc).toFixed(4)})`;
                    // the card behind them: from the whole screen to its tile, with round corners all the way
                    const sx = lerp(W, L.w, zc) / L.w, sy = lerp(V, L.h, zc) / L.h;
                    L.bg.style.display = '';
                    L.bg.style.transform = `translate(${lerp(-L.x, 0, zc).toFixed(1)}px, ${lerp(-L.y, 0, zc).toFixed(1)}px) scale(${sx.toFixed(4)}, ${sy.toFixed(4)})`;
                    L.bg.style.borderRadius = `${(L.R / sx).toFixed(2)}px / ${(L.R / sy).toFixed(2)}px`;
                }
            }

            // ...then the others slide in from beyond it, the nearest first
            const vt = b.top - y, far = Math.max(W, V) * .6;
            for (const t of b.others) {
                const q = t.zoomIn
                    ? out(clamp((p - .3 - .22 * t.rank) / .48))
                    : out(clamp((V - (vt + t.y)) / Math.max(1, Math.min(t.h, V * .6))));
                const s = q >= 1 ? '' : q.toFixed(4);
                if (s === t.s) continue;
                t.s = s;
                if (q >= 1) {
                    t.el.style.transform = '';
                    t.el.style.opacity = '';
                    t.el.classList.remove('away', 'moving');
                    continue;
                }
                t.el.classList.add('moving');
                const off = (1 - q) * (t.zoomIn ? far : 44);
                const ox = t.zoomIn ? t.dx * off : 0, oy = t.zoomIn ? t.dy * off : off;
                t.el.style.transform = `translate(${ox.toFixed(1)}px, ${oy.toFixed(1)}px) scale(${(.92 + .08 * q).toFixed(4)})`;
                t.el.style.opacity = q.toFixed(3);
                t.el.classList.toggle('away', q < .5);
            }
        }
        island(y);
    }

    // ---------- with a mouse: a move left partway is finished, the way you were scrolling ----------
    let lastY = window.scrollY, dir = 0, settleTimer = 0;
    const go = (top) => window.scrollTo({ top, behavior: 'smooth' });
    function settle() {
        if (glider || !root.classList.contains('deck') || reduced.matches) return;
        const y = window.scrollY;
        for (let i = 0; i < boxes.length; i++) {
            const b = boxes[i], n = boxes[i + 1];
            // a lead tile partway through zooming out
            if (b.z > 0 && y > b.top + 1 && y < b.top + b.z - 1) {
                const p = (y - b.top) / b.z;
                go((dir > 0 ? p > .04 : p > .96) ? b.top + b.z : b.top);
                return;
            }
            // the next box partway up the screen
            const t = n ? n.top - y : 0;
            if (n && t > 1 && t < V - 1) {
                const p = 1 - t / V;
                go((dir > 0 ? p > .04 : p > .96) ? n.top : n.top - V);
                return;
            }
        }
    }

    // ---------- the keys: a glide from stop to stop, drawn here so the page and its tiles move in the same frame ----------
    // The browser's own smooth scroll won't do: Windows with animation effects off turns it off, and that setting also
    // reports reduced motion, so a key press would jump. A glide is a cubic from where the page is, at the speed it's
    // going, so a second press joins on without a jolt. The zoom has an ease of its own, so a glide along it keeps some
    // speed at both ends; two full eases would multiply into a snap in the middle.
    const GLIDE = 950, GLIDE_ZOOM = 1050, FLOW = 260;
    let glider = null;
    function stopGlide() {
        if (!glider) return;
        cancelAnimationFrame(glider.raf);
        glider = null;
    }
    function glide(to) {
        const from = window.scrollY, d = to - from, v = glider ? glider.v : null;
        const zoom = boxes.some((b) => b.z && Math.min(from, to) >= b.top - 2 && Math.max(from, to) <= b.top + b.z + 2);
        const ms = zoom ? GLIDE_ZOOM : GLIDE, end = zoom ? d * .7 : 0, start = v === null ? end : v * ms;
        stopGlide();
        const g = glider = { to, ms, t0: performance.now(), v: 0, raf: 0 };
        const tick = (now) => {
            const s = clamp((now - g.t0) / ms), s2 = s * s, s3 = s2 * s;
            g.v = (d * (6 * s - 6 * s2) + start * (3 * s2 - 4 * s + 1) + end * (3 * s2 - 2 * s)) / ms;
            window.scrollTo({ top: from + d * (3 * s2 - 2 * s3) + start * (s3 - 2 * s2 + s) + end * (s3 - s2), behavior: 'instant' });
            frame();
            if (s < 1) g.raf = requestAnimationFrame(tick);
            else glider = null;
        };
        g.raf = requestAnimationFrame(tick);
    }
    ['wheel', 'touchstart', 'pointerdown'].forEach((ev) => window.addEventListener(ev, stopGlide, { passive: true }));

    // the arrow keys, Page Down, Page Up and the space bar step from stop to stop: each big card, each box open, a tall
    // box's foot. Held down, the next step joins on just before this one ends, so the page flows on through the stops
    document.addEventListener('keydown', (e) => {
        if (!root.classList.contains('deck') || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
        const space = e.key === ' ', arrow = e.key === 'ArrowDown' || e.key === 'ArrowUp';
        if (arrow && e.shiftKey) return;
        const down = e.key === 'PageDown' || e.key === 'ArrowDown' || (space && !e.shiftKey);
        const up = e.key === 'PageUp' || e.key === 'ArrowUp' || (space && e.shiftKey);
        if (!down && !up) { if (e.key !== 'Shift') stopGlide(); return; }
        const t = e.target;
        if (t.closest && t.closest(space ? 'input, textarea, select, button, summary, [contenteditable]' : 'input, textarea, select, [contenteditable]')) return;
        if (e.repeat && glider && performance.now() - glider.t0 < glider.ms - FLOW) { e.preventDefault(); return; }
        const stops = [];
        boxes.forEach((b) => { if (b.z) stops.push(b.top); stops.push(b.top + b.z); if (b.h > V) stops.push(b.top + b.z + b.h - V); });
        const y = window.scrollY;
        // pressed again the way it's going, the step after the one it's heading for; the other way, back from here
        const from = glider && (glider.to > y) === down ? glider.to : y;
        const to = down ? stops.find((s) => s > from + 2) : stops.reverse().find((s) => s < from - 2);
        if (to == null) { if (glider) e.preventDefault(); return; }
        e.preventDefault();
        glide(to);
    });

    let ticking = false;
    window.addEventListener('scroll', () => {
        const y = window.scrollY;
        if (y !== lastY) { dir = y > lastY ? 1 : -1; lastY = y; }
        if (zoomed) { clearTimeout(settleTimer); settleTimer = setTimeout(settle, 140); }
        if (ticking) return;
        ticking = true;
        requestAnimationFrame(() => { ticking = false; frame(); });
    }, { passive: true });
    // whatever changes the layout tells site.js, which passes it on
    window.addEventListener('site:measure', measure);
    wide.addEventListener('change', measure);

    // ---------- links to a tile, and the Tab key, open the box it is in ----------
    // the box open, scrolled far enough down it to show the element
    function reveal(el, b, behavior = 'instant') {
        let top = 0;
        for (let e = el; e && e !== b.slide; e = e.offsetParent) top += e.offsetTop;
        const open = b.top + b.z, foot = open + Math.max(0, b.h - V), y = window.scrollY;
        const at = open - y + top, tall = Math.min(el.offsetHeight, V - 100);
        if (y >= open - 1 && y <= foot + 1 && at >= 70 && at + tall <= V) return;
        window.scrollTo({ top: open + Math.min(Math.max(0, top - V * .35), Math.max(0, b.h - V)), behavior });
    }
    const boxOf = (el) => zoomed && boxes.find((b) => b.slide.contains(el));
    document.addEventListener('focusin', (e) => {
        const b = e.target.matches && e.target.matches(':focus-visible') && boxOf(e.target);
        if (b) requestAnimationFrame(() => reveal(e.target, b));
    });
    Site.land = (target) => { const b = boxOf(target); if (b) reveal(target, b); else target.scrollIntoView({ behavior: 'instant', block: 'start' }); };
    document.addEventListener('click', (e) => {
        const a = e.target.closest && e.target.closest('a[href^="#"]'), target = a && document.getElementById(a.hash.slice(1)), b = target && boxOf(target);
        if (!b) return;
        e.preventDefault();
        history.pushState(null, '', a.hash);
        reveal(target, b, 'smooth');
    });

    // ---------- opening a "what's broken" tile: the tiles around it move over instead of jumping ----------
    const fixes = [...document.querySelectorAll('.fix')];
    Site.toggle = (d, change) => {
        // the box keeps its height on a desktop, so there the page stays put; on a phone the tile you tapped does
        const run = () => (zoomed ? change() : Site.hold(d, change));
        if (reduced.matches || !document.startViewTransition) { run(); return; }
        fixes.forEach((f, k) => { f.style.viewTransitionName = `fix-${k}`; });
        document.startViewTransition(run).finished.finally(() => fixes.forEach((f) => { f.style.viewTransitionName = ''; }));
    };

    // ---------- the island ----------
    const dotsEl = document.getElementById('i-dots'), nameEl = document.getElementById('i-name'), toggle = document.getElementById('i-track');
    const mapEl = document.getElementById('i-map'), islandEl = document.getElementById('island');
    const LED = { Fixes: 'red', AI: 'green', Uptime: 'green', Support: 'green', Automation: 'green', Dashboards: 'green', Websites: 'green', Work: 'blue', Built: 'blue' };
    // sections: boxes in a row that share a marker
    const chapters = [];
    secs.forEach((s, i) => {
        const name = s.dataset.marker, last = chapters[chapters.length - 1];
        if (last && last.name === name) last.to = i; else chapters.push({ name, from: i, to: i, title: s.dataset.title.split(' | ')[0] });
    });
    const ol = document.createElement('ol');
    chapters.forEach((c) => {
        const led = LED[c.name];
        c.dot = document.createElement('i');
        dotsEl.appendChild(c.dot);
        const li = document.createElement('li'), a = c.link = document.createElement('a'), b = document.createElement('b');
        a.href = `#${secs[c.from].id}`;
        b.textContent = c.name;
        a.append(b, c.title);
        li.appendChild(a);
        ol.appendChild(li);
        if (led) c.dot.dataset.led = a.dataset.led = led;
    });
    mapEl.appendChild(ol);

    let index = -1, lastF = '';
    function island(y) {
        const probe = y + V * .5;
        let k = 0;
        for (let j = 0; j < chapters.length; j++) if (boxes[chapters[j].from].top <= probe) k = j;
        const c = chapters[k];
        if (k !== index) {
            index = k;
            chapters.forEach((o, j) => {
                o.dot.classList.toggle('done', j < k);
                o.dot.classList.toggle('on', j === k);
                if (j === k) o.link.setAttribute('aria-current', 'true'); else o.link.removeAttribute('aria-current');
            });
            nameEl.textContent = c.name;
            nameEl.classList.remove('swap');
            void nameEl.offsetWidth;
            nameEl.classList.add('swap');
            toggle.setAttribute('aria-label', `Sections: ${c.name}, ${k + 1} of ${chapters.length}`);
        }
        // how far through it you are, from when it becomes current to when the next one does
        const a = boxes[c.from].top, b = chapters[k + 1] ? boxes[chapters[k + 1].from].top : root.scrollHeight - V * .5;
        const f = clamp((probe - a) / Math.max(1, b - a)).toFixed(2);
        if (f !== lastF) { lastF = f; c.dot.style.setProperty('--f', f); }
    }

    function setMap(open) {
        mapEl.hidden = !open;
        toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
        islandEl.classList.toggle('open', open);
    }
    toggle.addEventListener('click', () => setMap(mapEl.hidden));
    mapEl.addEventListener('click', (e) => { if (e.target.closest('a')) setMap(false); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !mapEl.hidden) { setMap(false); toggle.focus(); } });
    document.addEventListener('pointerdown', (e) => { if (!mapEl.hidden && !islandEl.contains(e.target)) setMap(false); });
    islandEl.addEventListener('focusout', (e) => { if (!mapEl.hidden && e.relatedTarget && !islandEl.contains(e.relatedTarget)) setMap(false); });

    Site.measure();
})();
