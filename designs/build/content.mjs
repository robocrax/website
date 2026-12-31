// content.mjs: every word on the site, in one place. build.mjs turns it into the three designs (Dots, Rack, Bento)
// and the text files for AI assistants, so a change here changes all of them.
//
// p is the full text (Dots, Rack and the text files); b is the few words that fit a Bento tile.
//
// House rules for new copy: "we", never "I", and nobody's name. The brand is RoboCrax. Never size the reader's
// business (no "small business", no "SME"). No invented numbers, guarantees, awards or testimonials. 24x7 is about the
// servers and the monitoring: never promise support hours.

export const SITE = 'https://www.robocrax.com';
export const TAGLINE = 'We can fix all your tech';   // the headline, the page title, the social image and the text files all use this
export const CLOUD = 'https://cloud.robocrax.com/';   // the cloud console, top right in every design's menu
export const PHONE = '+64 20 477 4826';
export const TEL = 'tel:+64204774826';
export const wa = (text) => `https://wa.me/64204774826?text=${encodeURIComponent(text)}`;

export const META = {
    title: `${TAGLINE} | RoboCrax, Auckland`,
    description: 'We put AI to work in your business and keep the servers behind it up 99.9% of the time, 24x7. AI, hosting, IT support, automation and websites from Auckland.',
    og: 'AI that does the work, on servers that stay up. 99.9% uptime, 24x7, from Auckland.',
};

export const HOME = {
    title: `${TAGLINE}.`,
    lede: 'We put AI to work inside your business, on servers that stay up 99.9% of the time, 24x7. Then we look after the rest: websites, automation and IT support.',
    glance: [
        ['AI', 'Assistants and agents built into the tools you already use'],
        ['Uptime', '99.9%, on servers that run day and night'],
        ['Support', 'Fixed on your screen, while you watch'],
        ['Based', 'In Auckland, for businesses across New Zealand and Australia'],
    ],
};

// the tiles only Bento has
export const TILES = {
    clock: { h: '24x7', p: 'Servers that never clock off.' },
    robot: { h: 'Put AI on the payroll', p: 'It never calls in sick.' },
    kit: 'What we work with',
    place: { h: 'Auckland, New Zealand', p: 'Working with businesses across New Zealand and Australia.' },
    level: { h: 'Level 5 of 5', p: 'The top score for AI readiness, on every client website we host.' },
    session: { h: 'Two cursors, one screen', p: 'Yours and ours. End it whenever you like.' },
    flow: { h: 'Type it once', p: 'It turns up everywhere else by itself.' },
    hours: { h: '5 to 6 hours', p: 'back every week, at one business.' },
    rescue: { h: 'The store we rescued', p: 'Bots had it at 100% CPU, all day. It now idles at 5%.' },
    price: { h: 'Around $200 a year', p: 'hosts most standard sites, with updates, security and backups handled.' },
    sites: 'And more of them',
};

// what's broken, in the customer's words, and how we fix it
export const FIXES = {
    title: "What's broken?",
    lede: "Pick the one that sounds like your week. We'll show you how we fix it.",
    list: [
        { icon: 'spark', s: 'Everyone is using AI except us.', f: 'We start with the one job that eats the most hours: quotes, the inbox, stock checks, reports. AI does the work, your team approves it, and the next job goes on the list.', more: ['How we put AI to work', '#ai'], wa: "Hi, we'd like to put AI to work in our business" },
        { icon: 'globe', s: 'Our site keeps going down.', f: 'We move it to servers with 99.9% uptime, check it every minute and keep copies ready to step in. If one server stops, another takes over by itself.', more: ['How we stay online', '#uptime'], wa: 'Hi, our website keeps going down' },
        { icon: 'gauge', s: 'Everything is painfully slow.', f: "We find what's hogging it and clear it out. One online store came to us at 100% CPU, all day. It now idles at 5%.", more: ['The store we rescued', '#wordpress'], wa: 'Hi, our systems are painfully slow' },
        { icon: 'copy', s: 'We type everything twice.', f: "We join your systems up, so an order, a price or a stock count is entered once and turns up everywhere it's needed.", more: ['What we automate', '#automations'], wa: "Hi, we're typing the same data into more than one system" },
        { icon: 'chart', s: 'Nobody knows the real numbers.', f: 'We pull your store, invoices, bookings and spreadsheets onto one screen that keeps itself up to date.', more: ['See a dashboard', '#dashboards'], wa: "Hi, we'd like our numbers on one screen" },
        { icon: 'laptop', s: 'My laptop, email or printer is playing up.', f: 'Message us and share your screen. We fix it while you watch, and you can end the session whenever you like.', more: ['How support works', '#it-support'], wa: 'Hi, I need some IT support' },
        { icon: 'key', s: 'Our IT person left with the passwords.', f: 'We track down what you have, get every login back in your hands, write it all down and take over from there.', more: ['How we work', '#how'], wa: 'Hi, our IT person has left and we need someone to take over' },
        { icon: 'drive', s: 'Are we even backed up?', f: 'We find out by restoring a backup, not by hoping. Then we set up copies that run by themselves and tell us when one is missed.', more: ['How we back up', '#uptime'], wa: "Hi, we're not sure our data is backed up" },
    ],
};

export const AI = {
    title: 'Put AI on the payroll.',
    lede: "We're professional AI implementers. We find the work that slows your people down, build AI into the tools they already use, and stay to run it. It starts on time, never calls in sick and doesn't need a desk.",
    jobs: [
        { icon: 'chat', h: 'Answers from your own business', p: 'Staff or customers ask in plain words. The reply comes from your documents, prices and policies.', b: 'Ask in plain words. It replies from your documents, prices and policies.' },
        { icon: 'agent', h: 'Agents that finish the job', p: 'They draft the quote, sort the inbox, update the website or chase the invoice, then wait for your yes.', b: 'Quotes, inbox, invoices, web updates. Then they wait for your yes.' },
        { icon: 'scan', h: 'Paper in, data out', p: 'Invoices, order forms, catalogues and recordings become clean records in your systems.', b: 'Invoices and order forms become clean records.' },
        { icon: 'radar', h: "Found by other people's AI", p: 'Customers now ask assistants who to buy from. We make your website one they can read, search and question.', b: 'When customers ask an assistant who to buy from, it can read you.' },
    ],
    chargeTitle: 'You stay in charge',
    charge: 'Nothing goes out until a person says yes. Each agent sees only what its job needs, and everything it does is written down.',
    proofTitle: 'Already on the job',
    proof: [
        { h: 'A temple in Auckland', p: 'SSMB Auckland changes its announcement screens by WhatsApp. AI edits the slide, checks it on the real screen, and publishes once it has been approved.', b: 'SSMB Auckland changes its announcement screens by WhatsApp. AI edits the slide, then waits for approval.' },
        { h: 'Every client website we host', p: 'AI assistants can read, search and question all of them. Each one reaches the top level, 5 of 5, on isitagentready.com.', b: 'AI assistants can read, search and question all of them.' },
    ],
    cta: ['Talk to us about AI', "Hi, we'd like to put AI to work in our business"],
};

export const UPTIME = {
    title: '99.9% uptime, 24x7.',
    lede: "Picture a thousand hours. Our servers are on for 999 of them. That is under nine hours off in a whole year, and here is how we keep it that way.",
    caption: 'A thousand hours. One of them is off.',
    items: [
        { icon: 'servers', h: 'Five servers, not one', p: 'Standard websites run live on five machines at once. If one stops, the others are already answering.', b: 'Standard websites run live on five machines at once.' },
        { icon: 'refresh', h: 'Copied every minute', p: 'Shops, bookings and anything else that saves data are copied to standby servers every minute.', b: 'Shops and bookings, kept in step on standby servers.' },
        { icon: 'swap', h: 'Takes over by itself', p: 'If the main server goes quiet for ten minutes, a standby starts with the latest copy. Nobody has to be awake.', b: 'Ten minutes of silence and a standby steps in.' },
        { icon: 'drive', h: 'Backed up every hour', p: "Backups go to three separate places, so there's always a clean one to go back to.", b: 'To three separate places.' },
        { icon: 'eye', h: 'Checked every minute', p: "Day, night and public holidays. If something stops, it's our phone that goes off, not yours.", b: 'If something stops, our phone goes off, not yours.' },
        { icon: 'shield', h: 'No way in from the street', p: 'Each site lives in its own container behind Cloudflare, with no open ports to attack.', b: 'Every site sits in its own container behind Cloudflare, with no open ports to attack.' },
    ],
    cta: ['Talk to us about hosting', "Hi, we'd like to move to servers that stay up"],
};

export const SUPPORT = {
    title: 'Fixed while you watch.',
    lede: 'Real people, not a chatbot. Share your screen over a secure session, see everything we do, and end it whenever you like.',
    items: [
        { icon: 'laptop', h: 'Slow or crashing computers', p: 'Blue screens, freezes, malware and machines that take all morning to start.', b: 'Blue screens, freezes and malware.' },
        { icon: 'mail', h: 'Email and accounts', p: "Mail that won't send, sync errors, broken domains, lost passwords and migrations.", b: "Mail that won't send and lost passwords." },
        { icon: 'printer', h: 'Printers and scanners', p: 'Offline printers, driver conflicts, and the label machine only one person understands.', b: 'Offline again? Not for long.' },
        { icon: 'disk', h: 'Full disks', p: 'Hidden bloat cleared and files moved safely, often gigabytes at a time.', b: 'Gigabytes cleared, files moved safely.' },
        { icon: 'wifi', h: 'Networks and Wi-Fi', p: 'Dead spots, dropouts and guest access, sorted properly.', b: 'Dead spots, dropouts and guest access.' },
        { icon: 'badge', h: 'New starters', p: 'Laptop, email, logins and printer ready before they sit down.', b: 'Laptop, email and logins, ready first.' },
    ],
    stepsTitle: 'How a session works',
    steps: [
        { h: "Tell us what's wrong", p: 'A WhatsApp message is enough. A screenshot helps.' },
        { h: 'Open a session', p: 'AnyDesk, TeamViewer, RustDesk or Windows Quick Assist, whichever you prefer.' },
        { h: 'Watch it get fixed', p: 'It all happens on your screen, in real time.' },
    ],
    cta: ['Get something fixed', 'Hi, I need some IT support'],
};

export const AUTO = {
    title: 'Stop typing it twice.',
    lede: 'If someone on your team moves data between systems by hand, that is a job for a program. We build it, run it on our servers and keep an eye on it. One business gets five to six hours back every week.',
    items: [
        { icon: 'boxes', h: 'Stock that stays in step', p: 'Accounting stock reaches the online store every hour, with a warning if an update is late or looks wrong.', b: 'Accounting stock reaches the store every hour.' },
        { icon: 'form', h: 'Catalogues into order forms', p: 'Supplier catalogues become ready-to-send forms with running totals, delivery windows and minimum quantities.', b: 'Supplier catalogues, ready to order from.' },
        { icon: 'tag', h: 'Labels printed by a robot', p: "A national retailer's product labels come out in the right order, with each store's paperwork laid out to print.", b: 'Retail labels, printed in the right order.' },
        { icon: 'web', h: 'Data pulled from the web', p: 'Prices, stock and listings collected from websites and written straight into your database.', b: 'Prices and listings, straight into your database.' },
        { icon: 'webhook', h: 'Events that never go missing', p: 'Orders and payments from Stripe, Shopify or your CRM are logged, delivered and retried until they land.', b: 'Orders and payments, retried until they land.' },
        { icon: 'heart', h: 'Built to look after itself', p: 'Failed work is retried, every run is logged, and we hear about it when something needs a person.', b: 'Failed work retries. We hear about the rest.' },
    ],
    cta: ['Scope an automation with us', "Hi, we'd like to automate something"],
};

export const DASH = {
    title: 'Your whole business on one screen.',
    lede: 'Online store, invoices, bookings, stock, spreadsheets. We join them up and show the numbers you run the business on, refreshed without anyone exporting a report.',
    caption: 'Example dashboard with sample data',
    items: [
        { icon: 'join', h: 'One version of the numbers', p: 'Every source feeds the same screen, so nobody argues about whose spreadsheet is right.', b: 'Every source feeds the same screen.' },
        { icon: 'search', h: 'Find anything', p: 'Any customer, order or product, from one search box.', b: 'Any customer, order or product, one search.' },
        { icon: 'target', h: 'Built around the question', p: 'A weekly board for the CEO, launch trackers, stock watchlists: whatever you keep asking for.', b: 'Weekly boards, launch trackers, stock watchlists.' },
        { icon: 'lock', h: 'Private to your team', p: 'Behind a secure sign-in, on any phone, tablet or PC.', b: 'Behind a secure sign-in, on any device.' },
    ],
    cta: ['Talk to us about a dashboard', "Hi, we'd like to talk about a dashboard"],
};

export const WEB = {
    title: 'Websites that pull their weight.',
    lede: "We design them, build them, host them and look after them. Need a change? Message us and it's done. No control panel to learn, no ticket queue.",
    rescueTitle: 'The store we rescued',
    rescue: 'A busy online store, slowed to a crawl by bots and behind on its patches.',
    before: [
        { was: '100% CPU, all day', h: 'Idles at 5%', p: 'Scrapers from overseas now meet a challenge at the edge, before they reach the store.' },
        { was: 'Two critical security holes', h: 'Patched, with no sign of attack', p: 'Both closed, and the logs checked for anyone who got there first.', b: 'Two critical holes closed, and the logs checked.' },
        { was: 'Backups failing', h: 'Backups restored', p: 'Database backups run again, with storage and retention tuned.', b: 'They had been failing. Now they run again.' },
        { was: 'Shared managed hosting', h: 'Its own cloud server', p: 'Moved and upgraded, with every custom patch written down before the move.', b: 'Moved off shared hosting and upgraded, with every custom patch written down first.' },
    ],
    priceTitle: 'What it costs',
    price: 'Most standard sites cost around <strong>$200 a year</strong> to host, with updates, security and backups handled. Online stores and custom platforms are quoted individually.',
    cta: ['Talk to us about a website', "Hi, we'd like to talk about a website"],
};

// the work, in display order. Pictures: work/<id>-480 and -960, as .avif and .webp
export const SITES = {
    title: "Websites we've built, rebuilt or looked after",
    lede: 'Around 50 so far, from a kitchen maker in Henderson to specialist nurses in Sydney.',
    list: [
        { id: 'kitchenmaker', name: 'Kitchenmaker', url: 'https://www.kitchenmaker.co.nz/', host: 'kitchenmaker.co.nz', p: 'Custom kitchens and cabinetry, made in Henderson.' },
        { id: 'haritinyhomes', name: 'Hari Tiny Homes', url: 'https://www.haritinyhomes.co.nz/', host: 'haritinyhomes.co.nz', p: 'Tiny homes and granny flats, with plans and estimates online.' },
        { id: 'kiwiscrewpiles', name: 'Kiwi Screw Piles', url: 'https://www.kiwiscrewpiles.co.nz/', host: 'kiwiscrewpiles.co.nz', p: 'Steel foundations for houses and decks, installed in a day.' },
        { id: 'exlan', name: 'Exlan Auto Detailing', url: 'https://www.exlan.co.nz/', host: 'exlan.co.nz', p: 'Mobile car detailing across Auckland.' },
        { id: 'teamsports', name: 'Teamsports', url: 'https://www.teamsports.co.nz/', host: 'teamsports.co.nz', p: 'adidas sportswear and team gear, with a full online store.' },
        { id: 'footballhq', name: 'Football HQ', url: 'https://www.footballhq.co.nz/', host: 'footballhq.co.nz', p: 'adidas teamwear for football clubs across Oceania.' },
        { id: 'iprovidecare', name: 'iProvideCare', url: 'https://www.iprovidecare.com.au/', host: 'iprovidecare.com.au', p: 'Specialist nursing at home across Sydney.' },
        { id: 'arconsupplies', name: 'Arcon Supplies', url: 'https://www.arconsupplies.com.au/', host: 'arconsupplies.com.au', p: 'Reinforcing mesh and bar for builders in New South Wales.' },
        { id: 'swetafurnishing', name: 'Sweta Furnishing', url: 'https://www.swetafurnishing.co.nz/', host: 'swetafurnishing.co.nz', p: 'Made-to-measure curtains and blinds in Papatoetoe.' },
        { id: 'krishnasolutions', name: 'Krishna Solutions', url: 'https://krishnasolutions.co.nz/', host: 'krishnasolutions.co.nz', p: 'IT services and digital marketing in Auckland.' },
        { id: 'kkdecor', name: 'KK Decor', url: 'https://www.kkdecor.co.nz/', host: 'kkdecor.co.nz', p: 'Indoor and outdoor blinds, made to order.' },
        { id: 'conceptualise', name: 'Conceptualise', url: 'https://www.conceptualise.co.nz/', host: 'conceptualise.co.nz', p: 'Web design with every price published.' },
        { id: 'ssmb', name: 'SSMB Auckland', url: 'https://www.ssmb.org.nz/', host: 'ssmb.org.nz', p: 'A Hindu temple and community in Clevedon.', tag: 'Non-profit' },
    ],
    cta: ['Put your site on this list', "Hi, we'd like to talk about a website"],
};

export const TOOLS = {
    title: "If it doesn't exist, we build it.",
    lede: 'Some of what we have made because nothing on the shelf did the job.',
    list: [
        { id: 'atem', icon: 'camera', h: 'A live stream anyone can run', p: "SSMB Auckland's video desk, turned into one page on a phone, iPad or PC. Volunteers tap a camera and it's live.", link: ['Talk to us about going live', wa("Hi, we'd like to talk about live streaming")], track: 'whatsapp-atem', b: "SSMB Auckland's whole video desk, on one page. Tap a camera and it's live." },
        { id: 'respond', icon: 'phone', h: 'Live quizzes for a full room', p: "A quiz and polling app for SSMB Auckland's events. People join on their phones, answer live and race up the leaderboard.", link: ['Ask us for one', wa("Hi, we'd like a live quiz app for our events")], track: 'whatsapp-respond', b: 'Join on a phone, answer live, race up the leaderboard.' },
        { id: 'magento', icon: 'cube', h: 'Magento 2, from scratch', p: 'Modules for multi-store retail and wholesale: search, bulk ordering, stock sync, e-signing, partner rebates and more.', link: ['Talk to us about your store', wa("Hi, we'd like to talk about a Magento 2 store")], track: 'whatsapp-magento', b: 'Search, bulk orders, stock sync, e-signing and more.' },
        { id: 'gpmc', icon: 'photos', h: 'Every photo, at full quality', p: 'GPMC backs up every phone in the family to Google Photos through your own PC. Free and open source.', link: ['See how GPMC works', 'https://robocrax.github.io/gpmc-daemon/'], track: 'gpmc-page', b: 'GPMC backs up every phone in the family through your own PC. Free and open source.' },
        { id: 'heartbeats', icon: 'pulse', h: 'A pulse for silent devices', p: "A tiny container that watches the devices you can't install monitoring on, and speaks up when one goes quiet. Open source.", link: ['View it on GitHub', 'https://github.com/robocrax/heartbeats-ping-sidecar'], track: 'github-heartbeats-page', b: 'It speaks up when one goes quiet. Open source.' },
        { id: 'nzquiz', icon: 'sign', h: 'NZ Road Code practice', p: 'Unlimited practice for the learner licence test, with full mock exams. No ads and nothing to pay.', link: ['Start practising', 'https://nzroadcodequiz.robocrax.com/'], track: 'launch-quiz-page', b: 'Unlimited practice, no ads.' },
        { id: 'paper', icon: 'pen', h: 'Contracts, proposals and logos', p: 'Agreements and proposals laid out to win the deal, and old logos redrawn as vectors that print at any size.', link: ['Ask us about yours', wa("Hi, we'd like help with a proposal or logo")], track: 'whatsapp-paper', b: 'Laid out to win, sharp at any size.' },
        { id: 'jellyfin', icon: 'play', h: 'Members-only streaming', p: 'A private, ad-free Jellyfin server on our own hardware, in Full HD. Invite only.', link: ['Members, set up here', 'jellyfin'], track: 'jellyfin-page', b: 'A private Jellyfin server in Full HD. Invite only.' },
    ],
    cta: ['Tell us what you need', "Hi, we have something that needs building"],
};

export const HOW = {
    title: 'How we work',
    steps: [
        { h: "Tell us what's broken", p: 'Message or call. Plain words are fine.' },
        { h: 'We look before we quote', p: 'We check what you have, then tell you what to fix first and what it costs. No markups and no upsells.', b: 'What to fix first, and what it costs. No markups and no upsells.' },
        { h: 'We fix it', p: 'You see it working in your business, with your own data.', b: 'In your business, with your own data.' },
        { h: 'We keep it running', p: 'We watch the servers 24x7, handle the updates and backups, and give you a direct line to the people who built it.', b: 'Servers watched 24x7, and a direct line to the people who built it.' },
    ],
};

export const CONTACT = {
    title: "Tell us what's broken.",
    p: `Message or call ${PHONE}. RoboCrax is based in Auckland and works with businesses across New Zealand and Australia.`,
    cta: ['Message us on WhatsApp', "Hi, we'd like some help with our IT"],
    call: 'Call us',
};

export const TOOLBOX = [
    ['claude', 'Claude'], ['linux', 'Linux'], ['proxmox', 'Proxmox'], ['docker', 'Docker'], ['cloudflare', 'Cloudflare'],
    ['wordpress', 'WordPress'], ['go', 'Go'], ['python', 'Python'], ['nodejs', 'Node.js'],
];
