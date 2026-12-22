// images.mjs: draws the few pictures that can't be vectors: the share image (og.png), the home-screen icon, the logo
// search engines ask for, and favicon.ico for old browsers. Run it when the tagline or the logo changes:
//     node designs/build/images.mjs
// It needs Chrome or Edge on this PC and nothing else.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { HOME } from './content.mjs';
import { cable } from './art.mjs';

const site = fileURLToPath(new URL('../../', import.meta.url));
const chrome = [process.env.CHROME, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', '/usr/bin/google-chrome', '/usr/bin/chromium', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find((p) => p && fs.existsSync(p));
if (!chrome) throw new Error('No Chrome or Edge found. Set CHROME to where it is.');

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'rc-images-'));
const url = (file) => pathToFileURL(path.join(site, file)).href;
const sleep = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
let n = 0;
function shoot(html, w, h, clear = false) {
    const page = path.join(tmp, `${++n}.html`), png = path.join(tmp, `${n}.png`);
    fs.writeFileSync(page, `<!DOCTYPE html><meta charset="utf-8"><style>*{box-sizing:border-box}html,body{margin:0;width:${w}px;height:${h}px;overflow:hidden}</style>${html}`);
    execFileSync(chrome, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1', '--allow-file-access-from-files', `--user-data-dir=${path.join(tmp, `profile-${n}`)}`, '--virtual-time-budget=4000', ...(clear ? ['--default-background-color=00000000'] : []), `--window-size=${w},${h}`, `--screenshot=${png}`, pathToFileURL(page).href], { stdio: 'ignore' });
    // Edge comes back before it has saved the picture: wait until the file ends the way a PNG does
    for (let t = 0; t < 100; t++) {
        const data = fs.existsSync(png) ? fs.readFileSync(png) : Buffer.alloc(0);
        if (data.includes('IEND', Math.max(0, data.length - 12))) return data;
        sleep(200);
    }
    throw new Error(`${chrome} saved no picture`);
}
const save = (file, data) => { fs.writeFileSync(path.join(site, file), data); console.log(`wrote ${file} (${(data.length / 1024).toFixed(1)} KB)`); };

// ---------- the logo in a square ----------
const inner = fs.readFileSync(path.join(site, 'logo.svg'), 'utf8').replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '');
const square = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-87.6 0 628.27 628.27">${inner}</svg>`;
save('favicon.svg', Buffer.from(square));
const icon = (size, share) => `<body style="display:grid;place-items:center;background:#fff"><div style="width:${size * share}px;height:${size * share}px">${square.replace('<svg ', '<svg style="display:block" ')}</div>`;
save('apple-touch-icon.png', shoot(icon(180, .7), 180, 180));
save('icon-512.png', shoot(icon(512, .72), 512, 512));

// an .ico is a list of PNGs with a table in front
const frames = [16, 32, 48].map((s) => [s, shoot(`<body>${square.replace('<svg ', `<svg style="display:block" width="${s}" height="${s}" `)}`, s, s, true)]);
const table = Buffer.alloc(6 + 16 * frames.length);
table.writeUInt16LE(1, 2);
table.writeUInt16LE(frames.length, 4);
let at = table.length;
frames.forEach(([s, png], i) => {
    const o = 6 + 16 * i;
    table[o] = s; table[o + 1] = s;
    table.writeUInt16LE(1, o + 4); table.writeUInt16LE(32, o + 6);
    table.writeUInt32LE(png.length, o + 8); table.writeUInt32LE(at, o + 12);
    at += png.length;
});
save('favicon.ico', Buffer.concat([table, ...frames.map((f) => f[1])]));

// ---------- the picture people see when they share a link ----------
save('og.png', shoot(`<style>
@font-face { font-family: Unbounded; src: url(${url('assets/fonts/unbounded.woff2')}); font-weight: 500 700; }
@font-face { font-family: "Instrument Sans"; src: url(${url('assets/fonts/instrument-sans.woff2')}); font-weight: 400 700; }
body { position: relative; background: #10153A; color: #EEF0FB; --a-ink: #EEF0FB; --a-paper: #10153A; --a-mute: #6470B4; --blue: #4285F4; --green: #34A851; --amber: #FABB05; --red: #E94335; }
.name { position: absolute; left: 72px; top: 58px; display: flex; align-items: center; gap: 16px; font: 600 30px/1 Unbounded; letter-spacing: -.01em; }
.name svg { width: 54px; height: 54px; margin-left: -8px; }
h1 { position: absolute; left: 68px; top: 146px; margin: 0; font: 700 110px/1.02 Unbounded; letter-spacing: -.035em; }
p { position: absolute; left: 74px; top: 398px; margin: 0; font: 500 32px/1.3 "Instrument Sans"; color: #B3BAE0; }
.cable { position: absolute; left: 0; bottom: 6px; width: 1200px; height: 160px; }
.cb-led { fill: var(--green); } .cb-flow, .cb-spark { display: none; }
</style><body><div class="name">${square}RoboCrax</div><h1>${HOME.title.replace(' all', '<br>all')}</h1><p>AI implementation, IT support, and servers with 99.9% uptime, 24x7.</p>${cable()}`, 1200, 630));

sleep(500);
try { fs.rmSync(tmp, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 }); } catch { console.log(`left ${tmp} behind: the browser still had it open`); }
