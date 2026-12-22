/* tour.js: the Rack design's timeline. The page is a tour: every section is a stop, the camera blends between the
   current stop and the next as you scroll, and "Play tour" scrolls it for you. site.js says where the page is. */
(() => {
    'use strict';
    const Site = window.Site, scenes = Site.scenes;
    const header = document.querySelector('.site-head');
    const stageEl = document.getElementById('stage');
    const timeline = document.querySelector('.timeline');
    const phone = matchMedia('(max-width: 959.98px)');
    const lane = document.getElementById('tl-lane'), trackEl = document.getElementById('tl-track'), head = document.getElementById('tl-head');
    const timeEl = document.getElementById('tl-time'), durEl = document.getElementById('tl-dur'), nowEl = document.getElementById('tl-now');
    let vh = innerHeight, headH = 64, tlH = 56, win = 0, stageBottom = 0, mobile = phone.matches, covered = false;
    let sheets = [];

    // the line that decides which stop is current: 42% down the viewport beside the monitor, or the header's edge on a
    // phone, where each section opens with its window onto the rack. The camera travels while the next stop comes up:
    // the last half-viewport on a desktop, the window's height on a phone
    Site.probe = () => mobile ? headH + 1 : vh * .42;
    Site.span = () => mobile ? win : vh * .5;

    // one clip per section, coloured like the lights on the rack
    const LED = { Fixes: 'red', AI: 'green', Uptime: 'green', Support: 'green', Automation: 'green', Dashboards: 'green', Websites: 'green', Work: 'blue', Built: 'blue' };
    const clips = scenes.map((s) => {
        const li = document.createElement('li'), a = document.createElement('a'), label = document.createElement('span');
        a.className = 'tl-clip';
        a.href = `#${s.id}`;
        if (LED[s.dataset.marker]) a.dataset.led = LED[s.dataset.marker];
        label.textContent = s.dataset.marker;
        a.appendChild(label); li.appendChild(a); trackEl.appendChild(li);
        return { li, a, start: 0, end: 1, x: 0, w: 0 };
    });

    // tour time: the same pace as "Play tour", one viewport every 5.5 seconds, shown as minutes:seconds:frames at 30 fps
    const pad2 = (n) => String(n).padStart(2, '0');
    const timecode = (y) => { const f = Math.max(0, Math.round(y / (vh / 5.5) * 30)); return `${pad2(Math.floor(f / 1800))}:${pad2(Math.floor(f / 30) % 60)}:${pad2(f % 30)}`; };

    window.addEventListener('site:measure', () => {
        vh = innerHeight;
        mobile = phone.matches;
        headH = header.offsetHeight;
        tlH = timeline.offsetHeight;
        win = mobile ? (parseFloat(getComputedStyle(scenes[1]).paddingTop) || vh * .44) : 0;
        stageBottom = stageEl.getBoundingClientRect().bottom;
        sheets = scenes.map((s) => { const c = s.querySelector('.copy').getBoundingClientRect(); return [c.top + scrollY, c.bottom + scrollY]; });
        // each clip spans the stretch of scrolling during which its section is current
        const start = (i) => i === 0 ? 0 : Math.min(Site.maxScroll, Math.max(0, Site.tops[i] - Site.probe()));
        clips.forEach((c, i) => {
            c.start = start(i);
            c.end = i + 1 < clips.length ? start(i + 1) : Site.maxScroll;
            c.li.style.flexGrow = Math.max(1, c.end - c.start).toFixed(0);
        });
        const left = lane.getBoundingClientRect().left;
        clips.forEach((c) => { const r = c.li.getBoundingClientRect(); c.x = r.left - left; c.w = r.width; });
        durEl.textContent = timecode(Site.maxScroll);
        if (window.RackStage) {
            window.RackStage.setMobile(mobile);
            // on a phone the rack is framed in the window under the header; on a desktop it fills the monitor
            if (mobile) window.RackStage.setFrame(headH, win); else window.RackStage.setFrame(0, stageEl.clientHeight);
        }
    });

    window.addEventListener('site:section', (e) => {
        clips.forEach((c, k) => { if (k === e.detail.index) c.a.setAttribute('aria-current', 'true'); else c.a.removeAttribute('aria-current'); });
        nowEl.textContent = e.detail.marker;
    });

    const smooth = (t) => t * t * (3 - 2 * t);
    window.addEventListener('site:frame', (e) => {
        const { y, i, a, b, t } = e.detail;
        if (window.RackStage) window.RackStage.setBlend(a, b, smooth(t), y);

        // the playhead sits in the clip whose stretch of scrolling contains y
        const c = clips.find((k) => y < k.end) || clips[clips.length - 1];
        const p = Math.min(1, Math.max(0, (y - c.start) / Math.max(1, c.end - c.start)));
        head.style.transform = `translateX(${(c.x + p * c.w).toFixed(1)}px)`;
        timeEl.textContent = timecode(y);

        // on a phone, stop drawing the rack while a section's sheet covers the band it is seen in
        let hide = false;
        if (mobile) {
            const bandBottom = Math.min(stageBottom, vh - tlH);
            for (let k = Math.max(0, i - 1); k <= Math.min(scenes.length - 1, i + 1); k++) {
                if (sheets[k] && sheets[k][0] <= y + headH && sheets[k][1] >= y + bandBottom) hide = true;
            }
        }
        if (hide !== covered) {
            covered = hide;
            stageEl.classList.toggle('is-covered', hide);
            if (window.RackStage) window.RackStage.setVisible(!hide);
        }
    });
    window.addEventListener('rack:ready', Site.measure);

    // the status line follows the rack's power-on sequence, then goes back to what it said
    const status = document.getElementById('boot-status'), ready = status.textContent;
    window.addEventListener('rack:boot', (e) => { status.textContent = e.detail.done ? ready : e.detail.text; });

    // ---------- play the tour hands-free; any scroll of your own pauses it ----------
    const playBtn = document.getElementById('play-btn');
    let playing = false, lastTick = 0;
    function setPlaying(on) {
        playing = on;
        playBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
        playBtn.setAttribute('aria-label', on ? 'Pause tour' : 'Play tour');
        playBtn.querySelector('.tape').textContent = on ? 'Pause tour' : 'Play tour';
        if (on) { lastTick = performance.now(); requestAnimationFrame(playTick); Site.track('tour-play'); }
    }
    let at = 0;
    function playTick(now) {
        if (!playing) return;
        const dt = Math.min(.05, Math.max(0, now - lastTick) / 1000);
        lastTick = now;
        // browsers may round the scroll position, so the tour keeps its own
        if (Math.abs(at - scrollY) > 2) at = scrollY;
        at = Math.min(Site.maxScroll, at + vh / 5.5 * dt);
        window.scrollTo({ top: at, behavior: 'instant' });
        if (at >= Site.maxScroll - 1) { setPlaying(false); return; }
        requestAnimationFrame(playTick);
    }
    playBtn.addEventListener('click', () => {
        if (!playing && Site.maxScroll - scrollY < 2) window.scrollTo({ top: 0, behavior: 'instant' });
        setPlaying(!playing);
    });
    ['wheel', 'touchstart', 'pointerdown'].forEach((ev) => window.addEventListener(ev, (e) => {
        if (playing && !playBtn.contains(e.target)) setPlaying(false);
    }, { passive: true }));
    window.addEventListener('keydown', (e) => {
        if (playing && ['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End', ' ', 'Escape'].includes(e.key) && !playBtn.contains(e.target)) setPlaying(false);
    });
    document.addEventListener('visibilitychange', () => { if (document.hidden && playing) setPlaying(false); });

    nowEl.textContent = scenes[Math.max(0, Site.index)].dataset.marker;
    clips[Math.max(0, Site.index)].a.setAttribute('aria-current', 'true');
    Site.measure();
})();
