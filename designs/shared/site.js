/* site.js: what every design shares: the analytics hook, which section is current, the drawings that come alive as
   they scroll into view, and the example agent. Each design's own script draws its stage and listens for
   'site:frame' (every scroll frame: the current section, the next one and how far the page is between them)
   and 'site:section' (when the current section changes). */
(() => {
    'use strict';

    // ---------- analytics hook: if an analytics script (e.g. Umami) is added later, CTA clicks are reported ----------
    function track(name) {
        try { if (window.umami && typeof window.umami.track === 'function') window.umami.track(name); } catch (e) {}
    }
    document.addEventListener('click', (e) => {
        const el = e.target.closest('[data-track]');
        if (el) track(el.dataset.track);
    });

    // ---------- the current section ----------
    const scenes = Array.from(document.querySelectorAll('main [data-stage]'));
    // header links that stay lit while you read the sections they lead into
    const SUB = { automations: ['dashboards'], portfolio: ['tools'] };

    const Site = window.Site = {
        scenes,
        tops: [],
        maxScroll: 1,
        index: -1,
        frozen: false,    // while a form covers the page, the current section stays put
        track,
        // the line down the viewport that decides which section is current; a design may replace it
        probe: () => window.innerHeight * 0.42,
        // how far ahead of the next section the stage starts travelling toward it; a design may replace it
        span: () => window.innerHeight * 0.5,
        // where a link to something on this page takes you; a design may replace it
        land: (target) => target.scrollIntoView({ behavior: 'instant', block: 'start' }),
        measure,
        update,
    };

    function measure() {
        const y = window.scrollY;
        Site.tops = scenes.map((s) => s.getBoundingClientRect().top + y);
        Site.maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
        window.dispatchEvent(new Event('site:measure'));
        update();
    }

    const navLinks = Array.from(document.querySelectorAll('[data-nav]'));
    let firstActive = true;
    function setActive(i) {
        if (i === Site.index) return;
        Site.index = i;
        const s = scenes[i];
        if (s.dataset.title) document.title = s.dataset.title;
        navLinks.forEach((a) => {
            const key = a.dataset.nav;
            if (key === s.id || (SUB[key] || []).includes(s.id)) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
        });
        window.dispatchEvent(new CustomEvent('site:section', { detail: { index: i, id: s.id, stage: s.dataset.stage, marker: s.dataset.marker } }));
        if (!firstActive) track(`view-${s.id}`);
        firstActive = false;
    }

    function update() {
        if (!scenes.length || Site.frozen) return;
        const y = window.scrollY;
        const probe = y + Site.probe();
        const tops = Site.tops;
        let i = 0;
        for (let k = 0; k < scenes.length; k++) if (tops[k] <= probe) i = k;
        setActive(i);
        // the stage travels toward the next section while it comes up
        let t = 0;
        if (i + 1 < scenes.length) t = Math.min(1, Math.max(0, 1 - (tops[i + 1] - probe) / Math.max(1, Site.span())));
        const a = scenes[i].dataset.stage;
        const b = i + 1 < scenes.length ? scenes[i + 1].dataset.stage : a;
        window.dispatchEvent(new CustomEvent('site:frame', {
            detail: { y, i, a, b, t, progress: Math.min(1, Math.max(0, y / Site.maxScroll)) },
        }));
    }

    let ticking = false;
    window.addEventListener('scroll', () => {
        if (ticking) return;
        ticking = true;
        requestAnimationFrame(() => { ticking = false; update(); });
    }, { passive: true });
    // a deep link lands on its section even when fonts, images or a design's script change the layout above it,
    // as long as you haven't started scrolling yourself
    let userMoved = false;
    ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach((ev) => window.addEventListener(ev, () => { userMoved = true; }, { once: true, passive: true }));
    const settle = () => {
        const id = decodeURIComponent(location.hash.slice(1));
        const target = id && document.getElementById(id);
        if (target && !userMoved) Site.land(target);
    };
    window.addEventListener('load', settle);
    if (document.fonts) document.fonts.ready.then(settle);

    // a background tab holds animation frames back; catch up as soon as it's visible again
    document.addEventListener('visibilitychange', () => { if (!document.hidden) { ticking = false; update(); } });
    window.addEventListener('resize', measure);
    window.addEventListener('load', measure);
    if (document.fonts) document.fonts.ready.then(measure);
    // opening an answer or a late picture changes the page height
    if ('ResizeObserver' in window) new ResizeObserver(() => measure()).observe(document.body);
    measure();

    // ---------- drawings wait for you to reach them, then play ----------
    const art = document.querySelectorAll('.art, .dashb');
    if (!('IntersectionObserver' in window)) art.forEach((el) => el.classList.add('seen'));
    else {
        const io = new IntersectionObserver((list) => list.forEach((e) => {
            if (!e.isIntersecting) return;
            e.target.classList.add('seen');
            io.unobserve(e.target);
        }), { threshold: .35 });
        art.forEach((el) => io.observe(el));
    }

    // ---------- opening one answer closes another ----------
    // The one you tapped stays where it was on the screen, whatever closed above it. (Safari doesn't do that itself.)
    const answers = [...document.querySelectorAll('details[name]')];
    Site.hold = (el, change) => {
        const page = document.documentElement, y = el.getBoundingClientRect().top, until = performance.now() + 450;
        let held = true;
        const letGo = () => { held = false; };
        const by = ['touchstart', 'wheel', 'keydown'];
        by.forEach((ev) => window.addEventListener(ev, letGo, { passive: true }));
        page.style.overflowAnchor = 'none';
        change();
        // the answers may slide open and shut, so hold on until they have finished, or until you scroll
        const step = () => {
            const off = el.getBoundingClientRect().top - y;
            if (held && Math.abs(off) >= 1) window.scrollBy({ top: off, behavior: 'instant' });
            if (held && performance.now() < until) { requestAnimationFrame(step); return; }
            page.style.overflowAnchor = '';
            by.forEach((ev) => window.removeEventListener(ev, letGo));
        };
        step();
    };
    // a design may put its own motion around it
    Site.toggle = Site.hold;
    answers.forEach((d) => d.querySelector('summary').addEventListener('click', (e) => {
        e.preventDefault();
        Site.toggle(d, () => {
            const open = !d.open;
            answers.forEach((o) => { if (o !== d && o.getAttribute('name') === d.getAttribute('name')) o.open = false; });
            d.open = open;
        });
    }));

    // ---------- the example agent: it does nothing until you say yes ----------
    document.querySelectorAll('[data-ask]').forEach((box) => {
        const out = box.querySelector('.ask-out');
        const answer = (kind, reply) => {
            if (box.dataset.done) return;
            box.dataset.done = kind;
            out.textContent = reply;
            track(`ask-${kind}`);
        };
        box.querySelector('[data-ask-yes]').addEventListener('click', () => answer('yes', "Sent. A copy is in the customer's file, and I'll follow up on Thursday if they go quiet."));
        box.querySelector('[data-ask-no]').addEventListener('click', () => answer('no', 'No problem. What should I change?'));
    });
})();
