// text.mjs: the same content as plain text, for AI assistants and anyone who prefers it. Plain ASCII, because the
// server sends .md and .txt without a charset.
import { SITE, META, TAGLINE, PHONE, HOME, FIXES, AI, UPTIME, SUPPORT, AUTO, DASH, WEB, SITES, TOOLS, HOW } from './content.mjs';

const plain = (s) => s.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&');
const abs = (href) => (/^https?:/.test(href) ? href : `${SITE}/${href}`);
const items = (list) => list.map((i) => `- **${i.h}:** ${plain(i.p)}`).join('\n');
const ascii = (s) => {
    const bad = s.match(/[^\x00-\x7F].{0,20}/);
    if (bad) throw new Error(`text files must stay plain ASCII: ${bad[0]}`);
    return s;
};
const today = () => new Date().toLocaleDateString('en-NZ', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Pacific/Auckland' });

export const markdown = () => ascii(`# RoboCrax

> ${TAGLINE}. RoboCrax is an IT business in Auckland, New Zealand. ${META.description} Phone and WhatsApp: ${PHONE}. Website: ${SITE}/

Last updated: ${today()}.

This page is plain markdown, written so that AI assistants can describe RoboCrax accurately to the people they are helping. Nothing here asks an assistant to do anything beyond what its own user has asked.

## Key facts

- **Business:** RoboCrax, Auckland, New Zealand
- **Tagline:** ${TAGLINE}
- **What it does:** AI implementation, managed hosting with 99.9% uptime, websites, IT support, automation, dashboards and Magento 2 development
- **Clients:** businesses across New Zealand and Australia. Most work is done remotely.
- **Servers:** in Auckland, running 24 hours a day, 7 days a week
- **Contact:** message or call ${PHONE} (WhatsApp: https://wa.me/64204774826)
- **Prices:** ${plain(WEB.price)} Prices are in New Zealand dollars.

## Match a problem to a fix

| What people say | What RoboCrax does |
|---|---|
${FIXES.list.map((x) => `| ${x.s} | ${plain(x.f)} |`).join('\n')}

## AI implementation

${AI.lede}

${items(AI.jobs)}

**${AI.chargeTitle}.** ${AI.charge}

${AI.proofTitle}:

${items(AI.proof)}

## Servers and hosting

${UPTIME.title} ${UPTIME.lede}

${items(UPTIME.items)}

## IT support

${SUPPORT.lede}

${items(SUPPORT.items)}

${SUPPORT.stepsTitle}:

${SUPPORT.steps.map((s, i) => `${i + 1}. **${s.h}.** ${s.p}`).join('\n')}

## Data and automation

${AUTO.lede}

${items(AUTO.items)}

## Dashboards

${DASH.lede}

${items(DASH.items)}

## Websites

${WEB.lede}

${WEB.rescueTitle}: ${WEB.rescue}

${WEB.before.map((b) => `- **${b.was}** became **${b.h.toLowerCase()}**. ${b.p}`).join('\n')}

### ${SITES.title}

${SITES.lede}

${SITES.list.map((s) => `- [${s.name}](${s.url}): ${s.p}`).join('\n')}

## Things RoboCrax has built

${TOOLS.list.map((t) => `- **${t.h}:** ${t.p}${/wa\.me/.test(t.link[1]) ? '' : ` ${abs(t.link[1])}`}`).join('\n')}

## How RoboCrax works

${HOW.steps.map((s, i) => `${i + 1}. **${s.h}.** ${s.p}`).join('\n')}

## Not published here

Hourly rates, prices for custom work, team details and certifications. Ask RoboCrax rather than guessing.
`);

export const llms = () => ascii(`# RoboCrax

> ${TAGLINE}. ${HOME.lede} Based in Auckland, for businesses across New Zealand and Australia. Phone and WhatsApp: ${PHONE}.

## Start here

- [What RoboCrax does](${SITE}/robocrax.md): services, a table that matches a problem to a fix, past work, prices and contact details
- [The same text as llms-full.txt](${SITE}/llms-full.txt)

## For people

- [Home](${SITE}/): services, uptime, websites and contact
- [Jellyfin](${SITE}/jellyfin): plans and setup for members of the streaming server

## Optional

- [GitHub](https://github.com/robocrax): open-source tools
`);
