/* jellyfin.js: only the Jellyfin page uses this. It suggests a client for the visitor's device and opens the
   request-access form. */
(() => {
    'use strict';
    const Site = window.Site;

    // ---------- recommend a Jellyfin client for the visitor's device ----------
    function detectClientPlatform() {
        const ua = navigator.userAgent || navigator.vendor || window.opera;
        let descText, btnText, btnHref;

        if (/android/i.test(ua)) {
            if (/tv|smarttv|googletv|appletv|hbbtv|pov_tv|netcast.tv/i.test(ua)) {
                descText = 'Detected: <strong>Android TV / Smart TV</strong>. We recommend <strong>Fladder</strong> for native TV navigation.';
                btnHref = 'https://play.google.com/store/apps/details?id=nl.jknaapen.fladder';
                btnText = 'Get Fladder on Google Play';
            } else {
                descText = 'Detected: <strong>Android Mobile / Tablet</strong>. We recommend <strong>Findroid</strong> for modern playback.';
                btnHref = 'https://play.google.com/store/apps/details?id=dev.jdtech.jellyfin';
                btnText = 'Get Findroid on Google Play';
            }
        } else if (/iPad|iPhone|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) {
            descText = 'Detected: <strong>Apple iOS / iPadOS</strong>. We recommend the official <strong>Jellyfin Mobile</strong> client.';
            btnHref = 'https://apps.apple.com/us/app/jellyfin-mobile/id1480192618';
            btnText = 'Get Jellyfin on the App Store';
        } else if (/Macintosh|Mac OS X/i.test(ua)) {
            descText = 'Detected: <strong>macOS Desktop</strong>. Download <strong>Jellyfin Media Player v2</strong>.';
            btnHref = 'https://github.com/jellyfin/jellyfin-media-player/releases';
            btnText = 'Download for Mac';
        } else if (/Windows/i.test(ua)) {
            descText = 'Detected: <strong>Windows PC</strong>. Download <strong>Jellyfin Media Player v2</strong>.';
            btnHref = 'https://github.com/jellyfin/jellyfin-media-player/releases';
            btnText = 'Download for Windows';
        } else if (/Linux/i.test(ua)) {
            descText = 'Detected: <strong>Linux Desktop</strong>. Download <strong>Jellyfin Media Player v2</strong>.';
            btnHref = 'https://github.com/jellyfin/jellyfin-media-player/releases';
            btnText = 'Download for Linux';
        } else {
            descText = 'Detected: <strong>Web / Universal Client</strong>. Browse official client downloads.';
            btnHref = 'https://jellyfin.org/downloads/clients/';
            btnText = 'Browse all clients';
        }

        const desc = document.getElementById('jellyfin-detected-client-desc');
        const btn = document.getElementById('jellyfin-detected-client-btn');
        if (desc && btn) { desc.innerHTML = descText; btn.href = btnHref; btn.textContent = btnText; }
    }
    detectClientPlatform();

    // ---------- request-access modal (the jfa-go form loads only when first opened) ----------
    const modal = document.getElementById('invite-modal');
    if (modal) {
        let lastFocus = null;
        const openModal = () => {
            const frame = modal.querySelector('iframe');
            if (!frame.src) frame.src = frame.dataset.src;
            lastFocus = document.activeElement;
            Site.frozen = true;
            // lock the page without losing the scrollbar's width, so nothing behind the form reflows
            const bar = window.innerWidth - document.documentElement.clientWidth;
            modal.hidden = false;
            document.body.style.overflow = 'hidden';
            if (bar > 0) document.body.style.paddingRight = `${bar}px`;
            modal.querySelector('[data-close-invite]').focus({ preventScroll: true });   // focus moves; the page doesn't
            window.dispatchEvent(new Event('site:modal'));
            Site.track('request-access-opened');
        };
        const closeModal = () => {
            modal.hidden = true;
            document.body.style.overflow = '';
            document.body.style.paddingRight = '';
            Site.frozen = false;
            if (lastFocus) lastFocus.focus({ preventScroll: true });
            Site.update();
        };
        document.querySelectorAll('[data-open-invite]').forEach((b) => b.addEventListener('click', openModal));
        modal.querySelector('[data-close-invite]').addEventListener('click', closeModal);
        modal.addEventListener('click', (e) => { if (e.target === modal) closeModal(); });
        document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !modal.hidden) closeModal(); });
        window.addEventListener('hashchange', () => { if (!modal.hidden) closeModal(); });   // following a link always dismisses the form
    }
})();
