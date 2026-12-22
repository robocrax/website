// scenes.mjs: the sections of Dots and Rack. The two designs share this markup and style it their own way.
import { HOME, FIXES, AI, UPTIME, SUPPORT, AUTO, DASH, WEB, SITES, TOOLS, HOW, CONTACT, TEL, PHONE, wa } from './content.mjs';
import { icon, WHATSAPP, thousand, ask, dash } from './art.mjs';

export const attr = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
export const chat = (label, text, track, cls = 'btn btn-primary', ic = false) => `<a class="${cls}" data-track="${track}" href="${attr(wa(text))}" target="_blank" rel="noopener">${ic ? WHATSAPP : ''}${label}</a>`;
export const phone = (s) => s.replace(PHONE, PHONE.replace(/ /g, '&nbsp;'));
export const ext = (href) => (/^https?:/.test(href) ? ' target="_blank" rel="noopener"' : '');
export const shot = (s, sizes, lazy = true) => `<picture><source type="image/avif" srcset="work/${s.id}-480.avif 480w, work/${s.id}-960.avif 960w" sizes="${sizes}"><img src="work/${s.id}-960.webp" srcset="work/${s.id}-480.webp 480w, work/${s.id}-960.webp 960w" sizes="${sizes}" alt="The ${attr(s.name)} homepage" width="960" height="600"${lazy ? ' loading="lazy"' : ''} decoding="async"></picture>`;

const scene = (id, marker, title, body, { cls = '', tape = '', kicker = '' } = {}) => `
<section id="${id}" class="scene ${cls}" data-stage="${id}" data-marker="${marker}" data-title="${attr(title)} | RoboCrax" aria-labelledby="${id}-title">
<div class="copy">${tape ? `
<p class="kicker"><span class="tape">${tape}</span>${kicker}</p>` : ''}
${body.trim()}
</div>
</section>`;
const h2 = (id, text) => `<h2 class="title" id="${id}-title">${text}</h2>`;
const lede = (text) => `<p class="lede">${text}</p>`;
const items = (list) => `<div class="grid grid-2">
${list.map((i) => `<div class="item"><h3>${i.h}</h3><p>${i.p}</p></div>`).join('\n')}
</div>`;
const actions = (...links) => `<div class="actions">${links.join('')}</div>`;
const quiet = (label, href, track) => `<a class="btn btn-quiet" href="${href}"${track ? ` data-track="${track}"` : ''}>${label}</a>`;

export function scenes(design) {
    const rack = design === 'rack';
    return `<main id="main">` + [
        scene('home', 'Intro', 'We can fix your IT', `
<p class="kicker"><span class="status"><span class="led led-green" aria-hidden="true"></span><span id="boot-status">${HOME.status}</span></span></p>
<h1 id="home-title">${HOME.title}</h1>
${lede(HOME.lede)}
${actions(chat(CONTACT.cta[0], CONTACT.cta[1], 'whatsapp-hero', 'btn btn-primary', true), quiet("What's broken?", '#services'))}
<dl class="glance">
${HOME.glance.map(([k, v]) => `<div><dt class="tape">${k}</dt><dd>${v}</dd></div>`).join('\n')}
</dl>`, { cls: 'hero' }),

        scene('services', 'Fixes', "What's broken?", `
${h2('services', FIXES.title)}
${lede(FIXES.lede)}
<div class="fixes">
${FIXES.list.map((x, i) => `<details class="fix" name="fix"${i ? '' : ' open'}><summary>${icon(x.icon)}<span>${x.s}</span>${icon('plus', 'pl')}</summary><div class="fix-a"><p>${x.f}</p><p class="fix-go">${chat('Fix this for us', x.wa, `whatsapp-fix-${i + 1}`, 'btn btn-primary btn-small')}<a href="${x.more[1]}">${x.more[0]}</a></p></div></details>`).join('\n')}
</div>`),

        scene('ai', 'AI', 'AI implementation', `
${h2('ai', AI.title)}
${lede(AI.lede)}
${items(AI.jobs)}
<div class="block charge"><div><h3 class="h">${AI.chargeTitle}</h3><p>${AI.charge}</p></div><div class="panel">${ask()}</div></div>
<div class="block"><h3 class="h">${AI.proofTitle}</h3>
<ul class="proof">
${AI.proof.map((p) => `<li><h4>${p.h}</h4><p>${p.p}</p></li>`).join('\n')}
</ul></div>
${actions(chat(AI.cta[0], AI.cta[1], 'whatsapp-ai'))}`, { tape: 'AI-01', kicker: 'AI implementation' }),

        scene('uptime', 'Uptime', '99.9% uptime servers', `
${h2('uptime', UPTIME.title)}
${lede(UPTIME.lede)}
${rack ? `<figure class="hours">${thousand(50)}<figcaption>${UPTIME.caption}</figcaption></figure>` : '<p class="where">The cube has a thousand lights. One of them is out.</p>'}
${items(UPTIME.items)}
${actions(chat(UPTIME.cta[0], UPTIME.cta[1], 'whatsapp-hosting'))}`, { tape: 'UPS', kicker: 'Servers and hosting', cls: 'left' }),

        scene('it-support', 'Support', 'IT support', `
${h2('it-support', SUPPORT.title)}
${lede(SUPPORT.lede)}
${items(SUPPORT.items)}
<div class="block"><h3 class="h">${SUPPORT.stepsTitle}</h3>
<ol class="steps">
${SUPPORT.steps.map((s) => `<li><h4>${s.h}</h4><p>${s.p}</p></li>`).join('\n')}
</ol></div>
${actions(chat(SUPPORT.cta[0], SUPPORT.cta[1], 'whatsapp-it'))}`, { tape: 'KVM', kicker: 'IT support', cls: 'left' }),

        scene('automations', 'Automation', 'Data and automation', `
${h2('automations', AUTO.title)}
${lede(AUTO.lede)}
${items(AUTO.items)}
${actions(chat(AUTO.cta[0], AUTO.cta[1], 'whatsapp-automations'))}`, { tape: 'AUTO-01', kicker: 'Data and automation' }),

        scene('dashboards', 'Dashboards', 'Business dashboards', `
${h2('dashboards', DASH.title)}
${lede(DASH.lede)}
<figure class="shot">${dash()}</figure>
${items(DASH.items)}
${actions(chat(DASH.cta[0], DASH.cta[1], 'whatsapp-dashboards'))}`, { tape: 'DASH-01', kicker: 'Dashboards' }),

        scene('wordpress', 'Websites', 'Websites and hosting', `
${h2('wordpress', WEB.title)}
${lede(WEB.lede)}
<div class="block"><h3 class="h">${WEB.rescueTitle}</h3><p>${WEB.rescue}</p>
<ul class="steps-map">
${WEB.before.map((b) => `<li><span class="was">${b.was}</span><h4>${b.h}</h4><p>${b.p}</p></li>`).join('\n')}
</ul></div>
<div class="block"><div class="panel row-cta"><div><h3>${WEB.priceTitle}</h3><p>${WEB.price}</p></div>${chat(WEB.cta[0], WEB.cta[1], 'whatsapp-website')}</div></div>`, { tape: 'WEB-01', kicker: 'Websites and hosting' }),

        scene('portfolio', 'Work', "Websites we've built", `
${h2('portfolio', SITES.title)}
${lede(SITES.lede)}
<div class="sites" role="list">
${SITES.list.map((s, i) => `<div class="site${i ? '' : ' site-lg'}" role="listitem"><div class="frame"><span class="frame-url">${s.host}</span>${shot(s, i ? '(max-width: 600px) 74vw, 310px' : '(max-width: 600px) 74vw, 640px')}</div><h3><a href="${s.url}" target="_blank" rel="noopener" data-track="work-${s.id}">${s.name}</a>${s.tag ? ` <span class="tag">${s.tag}</span>` : ''}</h3><p>${s.p}</p></div>`).join('\n')}
</div>
${actions(chat(SITES.cta[0], SITES.cta[1], 'whatsapp-portfolio'))}`, { cls: 'left wide' }),

        scene('tools', 'Built', "Things we've built", `
${h2('tools', TOOLS.title)}
${lede(TOOLS.lede)}
<div class="services">
${TOOLS.list.map((t) => `<article class="service" id="${t.id}">${icon(t.icon)}<h3><a data-track="${t.track}" href="${attr(t.link[1])}"${ext(t.link[1])}>${t.h}</a></h3><p>${t.p}</p><p class="service-meta">${t.link[0]}</p></article>`).join('\n')}
</div>
${actions(chat(TOOLS.cta[0], TOOLS.cta[1], 'whatsapp-tools'))}`, { tape: 'TOOLS-01', kicker: 'Built in-house' }),

        scene('how', 'How', 'How we work', `
${h2('how', HOW.title)}
<ol class="steps">
${HOW.steps.map((s) => `<li><h3>${s.h}</h3><p>${s.p}</p></li>`).join('\n')}
</ol>`, { cls: 'left' }),

        scene('contact', 'Contact', "Tell us what's broken", `
<h2 id="contact-title">${CONTACT.title}</h2>
<p class="meta">${phone(CONTACT.p)}</p>
<div class="foot-actions">${chat(CONTACT.cta[0], CONTACT.cta[1], 'whatsapp-footer', 'btn btn-primary', true)}<a class="btn btn-quiet" data-track="call-footer" href="${TEL}">${CONTACT.call}</a></div>
<p class="foot-links"><a href="#home">Back to the top</a><a href="jellyfin">Jellyfin members</a><a href="https://github.com/robocrax" target="_blank" rel="noopener">GitHub</a></p>`, { cls: 'center site-foot' }),
    ].join('\n') + '\n</main>';
}
