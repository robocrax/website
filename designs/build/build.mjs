// build.mjs: writes the whole site from content.mjs. Run it from anywhere, it needs nothing installed:
//     node designs/build/build.mjs
//
//   content.mjs           every word on the site
//   art.mjs, icons.json   every drawing and icon
//   tpl-*.html            the shell of each page: Rack (the homepage), Dots, Bento and the Jellyfin page
//   scenes.mjs            the sections of Dots and Rack, which share their markup
//   bento.mjs             the same content as boxes of tiles
//   text.mjs              robocrax.md, llms.txt and llms-full.txt, written for AI assistants
//
// index.html, rack.html, dots.html, bento.html, jellyfin.html, robocrax.md, llms*.txt, robots.txt and sitemap.xml are
// generated: edit the files above, never those.
//
// The homepage is Rack, unless this browser last picked another design in the toggle (designs/switcher.js saves it).
// /rack, /dots and /bento always open that design.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SITE, META, TAGLINE, PHONE, CLOUD, wa } from './content.mjs';
import { WHATSAPP, icon } from './art.mjs';
import { scenes } from './scenes.mjs';
import { bento } from './bento.mjs';
import { markdown, llms } from './text.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../..');
const read = (p) => fs.readFileSync(path.resolve(here, p), 'utf8').replace(/\r\n/g, '\n');
const write = (name, text) => { fs.writeFileSync(path.join(root, name), text); console.log(`wrote ${name} (${(Buffer.byteLength(text) / 1024).toFixed(1)} KB)`); };
const esc = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

// styles go into the page itself, so the first paint waits for nothing else: comments and spare spaces out
const css = (...files) => files.map((f) => read(`../${f}`)).join('\n')
    .replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s+/g, ' ').replace(/ ?([{};,>]) ?/g, '$1').replace(/;}/g, '}').replace(/: /g, ':').trim();

// what search engines and assistants read about the business
const LD = {
    '@context': 'https://schema.org', '@type': 'ProfessionalService', '@id': `${SITE}/#business`,
    name: 'RoboCrax', url: `${SITE}/`, slogan: TAGLINE, description: META.description, telephone: PHONE.replace(/ /g, ''),
    logo: `${SITE}/icon-512.png`, image: `${SITE}/og.png`,
    address: { '@type': 'PostalAddress', addressLocality: 'Auckland', addressCountry: 'NZ' },
    areaServed: [{ '@type': 'Country', name: 'New Zealand' }, { '@type': 'Country', name: 'Australia' }],
    sameAs: ['https://github.com/robocrax'],
    hasOfferCatalog: { '@type': 'OfferCatalog', name: 'Services', itemListElement: ['AI implementation', 'Managed hosting with 99.9% uptime', 'Website design and care', 'IT support', 'Data and automation', 'Dashboards', 'Magento 2 development'].map((name) => ({ '@type': 'Offer', itemOffered: { '@type': 'Service', name } })) },
};

// the homepage opens the design this browser last picked. Not on Back or Forward, which return to the page as it was
const REMEMBER = `/* the design picked last in this browser */try{const d=localStorage.getItem('design'),n=performance.getEntriesByType('navigation')[0];if(/^(dots|bento)$/.test(d)&&!/^#(quick-connect|tv-setup)$/.test(location.hash)&&!(n&&n.type==='back_forward')){document.documentElement.style.visibility='hidden';location.replace(d+location.search+location.hash);}}catch(e){}`;

const head = ({ title, description, og, canonical, ld, home, remember }) => `<meta charset="utf-8">
<title>${title}</title>
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${canonical}">
${home ? '<link rel="alternate" type="text/markdown" href="/robocrax.md" title="RoboCrax in plain text">\n' : ''}<link rel="icon" href="favicon.ico" sizes="32x32">
<link rel="icon" href="favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="apple-touch-icon.png">
<meta property="og:type" content="website">
<meta property="og:site_name" content="RoboCrax">
<meta property="og:locale" content="en_NZ">
<meta property="og:url" content="${canonical}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(og)}">
<meta property="og:image" content="${SITE}/og.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${TAGLINE}. RoboCrax, Auckland.">
<meta name="twitter:card" content="summary_large_image">
<script>document.documentElement.classList.add('js');${home ? "/* links from the first Jellyfin site and the old homepage guide */if(/^#(quick-connect|tv-setup)$/.test(location.hash))location.replace('jellyfin#quick-connect');" : ''}${remember ? REMEMBER : ''}</script>${ld ? `
<script type="application/ld+json">${JSON.stringify(ld)}</script>` : ''}`;

function page(tpl, file, parts) {
    let out = read(tpl);
    for (const [key, val] of Object.entries({ WA: WHATSAPP, WAME: esc(wa("Hi, we'd like some help with our IT")), CLOUD, CLOUDIC: icon('cloud'), ...parts })) out = out.replaceAll(`<!--@${key}-->`, () => val);
    const left = out.match(/<!--@\w+-->/);
    if (left) throw new Error(`${tpl}: nothing to put in ${left[0]}`);
    write(file, out);
}

const HOME_HEAD = { title: META.title, description: META.description, og: META.og, canonical: `${SITE}/`, ld: LD, home: true };
const HOMEPAGE = head(HOME_HEAD);
const RACK = { CSS: css('rack/fonts.css', 'rack/page.css', 'rack/rack.css', 'shared/art.css'), MAIN: scenes('rack') };
page('tpl-rack.html', 'index.html', { HEAD: head({ ...HOME_HEAD, remember: true }), ...RACK });
page('tpl-rack.html', 'rack.html', { HEAD: HOMEPAGE, ...RACK });
page('tpl-signal.html', 'dots.html', { HEAD: HOMEPAGE, CSS: css('signal/fonts.css', 'signal/signal.css', 'shared/art.css'), MAIN: scenes('signal') });
page('tpl-bento.html', 'bento.html', { HEAD: HOMEPAGE, CSS: css('bento/fonts.css', 'bento/bento.css', 'shared/art.css'), MAIN: bento() });
page('tpl-jellyfin.html', 'jellyfin.html', {
    HEAD: head({ title: 'Jellyfin streaming | RoboCrax', description: 'Private, ad-free Jellyfin streaming on dedicated hardware. Plans, setup and the Smart TV Quick Connect guide.', og: 'Private, ad-free streaming for your household, with a free trial to start.', canonical: `${SITE}/jellyfin` }),
    CSS: css('signal/fonts.css', 'signal/signal.css', 'signal/jellyfin.css'),
});

const md = markdown();
write('robocrax.md', md);
write('llms-full.txt', md);
write('llms.txt', llms());
// AI assistants are named because some only look for their own entry. Content-Signal (contentsignals.org) says yes to search
// and AI answers and, as on the client sites, nothing about training AI models
const AI_AGENTS = ['GPTBot', 'OAI-SearchBot', 'ChatGPT-User', 'ClaudeBot', 'Claude-User', 'Claude-SearchBot', 'PerplexityBot', 'Perplexity-User', 'Google-Extended', 'Applebot-Extended'];
write('robots.txt', `# Search engines and AI assistants are welcome. Everything about RoboCrax in one plain file: ${SITE}/robocrax.md
User-agent: *
${AI_AGENTS.map((a) => `User-agent: ${a}`).join('\n')}
Content-Signal: search=yes, ai-input=yes
Allow: /

Sitemap: ${SITE}/sitemap.xml
`);
write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${['/', '/jellyfin', '/robocrax.md'].map((p) => `  <url><loc>${SITE}${p}</loc></url>`).join('\n')}\n</urlset>\n`);

// the last word: the site speaks as "we", and writes its own name properly
for (const f of ['index.html', 'dots.html', 'bento.html', 'jellyfin.html', 'robocrax.md', 'llms.txt']) {
    const text = fs.readFileSync(path.join(root, f), 'utf8').replace(/<(script|style|svg)[\s\S]*?<\/\1>/g, ' ').replace(/<[^>]+>/g, ' ');
    const bad = text.match(/.{0,30}(\bI(?:'m|'ll|'ve|'d)?\b(?! send it)|\bRobocrax\b|\bROBOCRAX\b).{0,30}/);
    if (bad) console.warn(`  check the wording in ${f}: "${bad[0].trim()}"`);
}
