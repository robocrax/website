// bento.mjs: the site's content as Apple-style bento boxes, one box of tiles per section.
//
// Sizes: on a desktop a box is 12 columns wide, and cN rN give a tile N columns and N rows. On a phone it is two
// columns wide: p1 is a small tile, p2 a wide one, and pr2 is a small one two rows tall. bento.css does the rest.
// Every tile gets a few words (b in content.mjs) and, where there is one, a drawing. "lead" is the tile that fills the
// screen when its box arrives.
import { HOME, FIXES, AI, UPTIME, SUPPORT, AUTO, DASH, WEB, SITES, TOOLS, HOW, CONTACT, TOOLBOX, TILES, TEL } from './content.mjs';
import { icon, brand, cable, robot, clock, thousand, servers, session, flow, rescue, level, stream, quiz, photos, ask, dash } from './art.mjs';
import { attr, chat, ext, phone, shot } from './scenes.mjs';

const tile = (cls, inner, more = '') => `<div class="tile ${cls}"${more}>${inner}</div>`;
const small = (cls, i) => tile(cls, `${icon(i.icon)}<div class="say"><h3>${i.h}</h3><p>${i.b || i.p}</p></div>`);
const say = (h, p, tag = 'h3') => `<div class="say"><${tag}${tag === 'h3' ? '' : ' class="h3"'}>${h}</${tag}>${p ? `<p>${p}</p>` : ''}</div>`;
const head = (cls, id, title, lede, cta = '') => tile(`lead t-head ${cls}`, `<h2 id="${id}-title">${title}</h2>${lede ? `<p class="lede">${lede}</p>` : ''}${cta ? `<div class="actions">${cta}</div>` : ''}`);
const site = (s, cls) => `<article class="tile site ${cls}">${shot(s, '(max-width: 1023px) 340px, 440px')}<h3><a href="${s.url}" target="_blank" rel="noopener" data-track="work-${s.id}">${s.name}</a></h3><p>${s.p}</p></article>`;
const linked = (t, cls, art = '') => `<article class="tile link ${cls}" id="${t.id}">${art || icon(t.icon)}<div class="say"><h3><a data-track="${t.track}" href="${attr(t.link[1])}"${ext(t.link[1])}>${t.h.replace(/\S+-\S+/g, '<span class="nb">$&</span>')}</a></h3><p>${t.b}</p></div></article>`;

const box = (id, marker, title, tiles, { by = `${id}-title`, cls = '' } = {}) => `
<section id="${id}" class="bs ${cls}" data-stage="${id}" data-marker="${marker}" data-title="${attr(title)} | RoboCrax" ${by.startsWith('=') ? `aria-label="${by.slice(1)}"` : `aria-labelledby="${by}"`}>
<div class="slide"><div class="bento b-${id}">
${tiles.join('\n')}
</div></div>
</section>`;

export function bento() {
    const tool = Object.fromEntries(TOOLS.list.map((t) => [t.id, t]));
    const [answers, agents, paper, found] = AI.jobs, [five, copied, takes, backed, checked, noway] = UPTIME.items;
    const [stock, forms, labels, scrape, events, self] = AUTO.items, [, patched, restored, own] = WEB.before;
    return `<main id="main">` + [
        box('home', 'Intro', 'We can fix your IT', [
            tile('lead t-hero c8 r2 p2', `<p class="status"><span class="led" aria-hidden="true"></span>${HOME.status}</p><h1 id="home-title">${HOME.title}</h1><p class="lede">${HOME.lede}</p><div class="actions">${chat(CONTACT.cta[0], CONTACT.cta[1], 'whatsapp-hero', 'btn btn-primary', true)}<a class="btn btn-quiet" href="#services">What's broken?</a></div>${cable()}`),
            tile('blue t-robot c4 p1', `${say(TILES.robot.h, TILES.robot.p, 'h2')}${robot()}`),
            tile('ink t-clock c4 p1', `${clock()}${say(TILES.clock.h, TILES.clock.p, 'h2')}`),
            tile('t-kit c8 p2', `<h2 class="h3">${TILES.kit}</h2><ul class="kit">${TOOLBOX.map(([k, label]) => `<li>${brand(k)}${label}</li>`).join('')}</ul>`),
            tile('t-place c4 p2', `${icon('pin')}${say(TILES.place.h, TILES.place.p, 'h2')}`),
        ]),

        box('services', 'Fixes', "What's broken?", [
            head('t-wide c12 p2', 'services', FIXES.title, FIXES.lede),
            ...FIXES.list.map((x, i) => `<details class="tile fix c3 p1" name="fix" style="--o:${i * 2}"><summary>${icon(x.icon)}<span>${x.s}</span>${icon('plus', 'pl')}</summary><div class="fix-a"><p>${x.f}</p><p class="fix-go">${chat('Fix this for us', x.wa, `whatsapp-fix-${i + 1}`, 'btn btn-white btn-small')}<a href="${x.more[1]}">${x.more[0]}</a></p></div></details>`),
        ]),

        box('ai', 'AI', 'AI implementation', [
            head('blue c5 r2 p2', 'ai', AI.title, AI.lede, chat(AI.cta[0], AI.cta[1], 'whatsapp-ai', 'btn btn-white')),
            tile('t-ask c4 r2 p2', `${say(AI.chargeTitle, 'Nothing goes out until a person says yes.')}${ask()}`),
            tile('t-level c3 p2', `${level()}${say(TILES.level.h, TILES.level.p)}`),
            tile('ink c3 p2', `${icon('screen')}${say(AI.proof[0].h, AI.proof[0].b)}`),
            small('c3 p1', answers), small('c3 p1', agents), small('c3 p1', paper), small('c3 p1', found),
        ]),

        box('uptime', 'Uptime', '99.9% uptime servers', [
            tile('lead t-head ink t-hours c7 r2 p2', `<div class="words"><h2 id="uptime-title">${UPTIME.title}</h2><p class="lede">${UPTIME.lede}</p><div class="actions">${chat(UPTIME.cta[0], UPTIME.cta[1], 'whatsapp-hosting', 'btn btn-white')}</div></div><figure>${thousand(40)}<figcaption>${UPTIME.caption}</figcaption></figure>`),
            tile('t-servers c5 p2', `${servers()}${say(five.h, five.b)}`),
            small('green c5 p1', copied), small('c3 p1', takes), small('c3 p1', backed), small('c3 p1', checked), small('c3 p2', noway),
        ]),

        box('it-support', 'Support', 'IT support', [
            head('c5 r2 p2', 'it-support', SUPPORT.title, SUPPORT.lede, chat(SUPPORT.cta[0], SUPPORT.cta[1], 'whatsapp-it')),
            tile('t-session c4 r2 p2', `${session()}${say(TILES.session.h, TILES.session.p)}`),
            tile('ink t-steps c3 r2 p2', `<h3>${SUPPORT.stepsTitle}</h3><ol class="steps">${SUPPORT.steps.map((s) => `<li><h4>${s.h}</h4><p>${s.p}</p></li>`).join('')}</ol>`),
            ...SUPPORT.items.map((i) => small('c2 p1', i)),
        ]),

        box('automations', 'Automation', 'Data and automation', [
            head('c5 r2 p2', 'automations', AUTO.title, AUTO.lede, chat(AUTO.cta[0], AUTO.cta[1], 'whatsapp-automations')),
            tile('t-flow c4 r2 p2', `${flow()}${say(TILES.flow.h, TILES.flow.p)}`),
            tile('amber t-big c3 p2', say(TILES.hours.h, TILES.hours.p)),
            small('c3 p1', self), small('c3 p1', stock), small('c3 p1', forms), small('c2 p1', labels), small('c2 p1', scrape), small('c2 p1', events),
        ]),

        box('dashboards', 'Dashboards', 'Business dashboards', [
            head('c4 r2 p2', 'dashboards', DASH.title, DASH.lede, chat(DASH.cta[0], DASH.cta[1], 'whatsapp-dashboards')),
            tile('t-dash c8 r2 p2', dash()),
            ...DASH.items.map((i) => small('c3 p1', i)),
        ]),

        box('wordpress', 'Websites', 'Websites and hosting', [
            head('c8 p2', 'wordpress', WEB.title, WEB.lede, chat(WEB.cta[0], WEB.cta[1], 'whatsapp-website')),
            tile('amber t-big c4 p2', say(TILES.price.h, TILES.price.p)),
            tile('t-rescue c5 r2 p2', `${rescue()}${say(TILES.rescue.h, TILES.rescue.p)}`),
            tile('c4 p1', `${icon('shield')}${say(patched.h, patched.b)}`),
            tile('c3 p1', `${icon('drive')}${say(restored.h, restored.b)}`),
            tile('c7 p2', `${icon('servers')}${say(own.h, own.b)}`),
        ]),

        box('portfolio', 'Work', "Websites we've built", [
            head('ink t-tall c4 r2 p2', 'portfolio', SITES.title, SITES.lede, chat(SITES.cta[0], SITES.cta[1], 'whatsapp-portfolio', 'btn btn-white')),
            ...SITES.list.slice(0, 4).map((s) => site(s, 'c4 p1')),
        ]),
        box('more-work', 'Work', "Websites we've built", SITES.list.slice(4).map((s, i) => site(s, i === 4 ? 'lead c4 p2' : 'c4 p1')), { by: `=${TILES.sites}`, cls: 'joined' }),

        box('tools', 'Built', "Things we've built", [
            head('c4 p2', 'tools', TOOLS.title, TOOLS.lede),
            linked(tool.atem, 'ink t-stream c5 r2 p2', stream()),
            linked(tool.respond, 't-quiz c3 r2 p1 pr2', quiz()),
            linked(tool.magento, 'c4 p1'),
            linked(tool.gpmc, 't-photos c3 p2', photos()),
            linked(tool.heartbeats, 'c3 p1'), linked(tool.nzquiz, 'c2 p1'), linked(tool.paper, 'c2 p1'), linked(tool.jellyfin, 'c2 p2'),
        ]),

        box('how', 'How', 'How we work', [
            head('blue t-wide c12 p2', 'how', HOW.title, '', chat('Start with a message', CONTACT.cta[1], 'whatsapp-how', 'btn btn-white')),
            `<ol class="sub c12 p2">${HOW.steps.map((s) => `<li class="tile step">${say(s.h, s.b || s.p)}</li>`).join('')}</ol>`,
        ]),

        box('contact', 'Contact', "Tell us what's broken", [
            tile('lead t-head ink t-last c8 r2 p2', `<h2 id="contact-title">${CONTACT.title}</h2><p class="lede">${phone(CONTACT.p)}</p><div class="actions">${chat(CONTACT.cta[0], CONTACT.cta[1], 'whatsapp-footer', 'btn btn-primary', true)}<a class="btn btn-ghost" data-track="call-footer" href="${TEL}">${CONTACT.call}</a></div>${cable(' loose')}`),
            tile('copy t-foot c4 r2 p2', `<img src="logo.svg" alt="" width="66" height="92" loading="lazy"><p class="foot-links"><a href="#home">Back to the top</a><a href="jellyfin">Jellyfin members</a><a href="https://github.com/robocrax" target="_blank" rel="noopener">GitHub</a></p>`),
        ], { cls: 'site-foot' }),
    ].join('\n') + '\n</main>';
}
