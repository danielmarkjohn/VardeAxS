// Drive a real browser at a running Varde and record what it actually renders.
//
// The companion to scripts/smoke.sh, and it exists because that script cannot see this. The build
// gate proves the code compiles, the spec gate proves the specs that exist pass, and smoke.sh
// proves the HTTP surface answers with a signed-in member. None of them says whether React mounts —
// a bundle that 200s and a bundle that throws on its first line are indistinguishable from outside
// the browser.
//
// It earned its place on the first run. smoke.sh passed 12 of 12 while the member picker rendered
// "Nobody lives here yet" to a household of three, because every observable query was answering
// from the wrong MongoDB. No gate here reaches an injected Mongo connection or a websocket; this
// one does, by looking.
//
// Headless Chrome over the DevTools protocol, with no new dependency: Node has a global WebSocket
// and the protocol is plain JSON over it. Adding Playwright to a repository whose frontend has no
// test browser would be a bigger change than the thing being verified.
//
// Chrome's own --screenshot flag is deliberately not used: combined with --virtual-time-budget it
// does not exit, and it hung for three minutes before this was written. Page.captureScreenshot
// over the protocol is the reliable form.
//
// Usage:
//   node scripts/browser-check.mjs                       # the anonymous picker, two widths
//   COOKIE="$(…)" ROUTES='today|/house/today|1280,800' node scripts/browser-check.mjs
//
// COOKIE takes one `name=value` pair — the .varde-member cookie minted by POST /api/identity/sign-in.
// Everything past the picker needs it.

import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync, mkdirSync, readFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
// The app's address, from `.env` if this machine has one, else Chronicle's own default. Hard-coding
// 5000 here was wrong on any machine where another project owns that port — this harness would then
// photograph somebody else's application and report on it in perfect detail.
const envFile = new URL('../.env', import.meta.url);
const settings = Object.fromEntries(
    (existsSync(envFile) ? readFileSync(envFile, 'utf8') : '')
        .split('\n')
        .map(line => line.trim())
        .filter(line => line && !line.startsWith('#') && line.includes('='))
        .map(line => [line.slice(0, line.indexOf('=')).trim(), line.slice(line.indexOf('=') + 1).trim()])
);
const APP_PORT = process.env.VARDE_APP_PORT ?? settings.VARDE_APP_PORT ?? '5000';
const BASE = process.env.BASE ?? `http://localhost:${APP_PORT}`;
const OUT = process.env.OUT ?? './browser-evidence';
const PORT = Number(process.env.CDP_PORT ?? 9333);
// The member picker arrives over a websocket after first paint, so a load-event snapshot is early.
const SETTLE = Number(process.env.SETTLE ?? 6000);

// The wall tablet is the primary surface and the phones are secondary. Both widths are captured
// because a layout that only works at one of them is the most likely thing this finds.
// Defaults cover the one surface that needs no cookie: the sign-in picker, which is also the only
// anonymous route in the application and therefore the one whose failure locks everybody out.
const ROUTES = (process.env.ROUTES ?? [
    'picker-tablet|/|1280,800',
    'picker-phone|/|390,844',
].join(' ')).split(' ');

mkdirSync(OUT, { recursive: true });
const profile = mkdtempSync(join(tmpdir(), 'varde-cdp-'));
const chrome = spawn(CHROME, [
    '--headless', '--disable-gpu', '--no-sandbox', '--no-first-run', '--hide-scrollbars',
    `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, 'about:blank',
], { stdio: 'ignore' });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let done = false;
const cleanup = () => {
    if (done) return; done = true;
    try { chrome.kill('SIGKILL'); } catch { /* already gone */ }
    try { rmSync(profile, { recursive: true, force: true }); } catch { /* disposable */ }
};
process.on('exit', cleanup);
process.on('SIGINT', () => { cleanup(); process.exit(130); });

async function attach() {
    for (let attempt = 0; attempt < 60; attempt++) {
        try {
            const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
            const page = list.find((t) => t.type === 'page');
            if (page) return page;
        } catch { /* port not open yet */ }
        await sleep(250);
    }
    throw new Error('Chrome never exposed a page target');
}

const page = await attach();
const socket = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((resolve, reject) => {
    socket.addEventListener('open', resolve, { once: true });
    socket.addEventListener('error', reject, { once: true });
});

let nextId = 1;
const pending = new Map();
let bucket = null;

socket.addEventListener('message', (event) => {
    const message = JSON.parse(event.data);
    if (message.id && pending.has(message.id)) { pending.get(message.id)(message); pending.delete(message.id); return; }
    if (!bucket) return;
    const p = message.params;
    switch (message.method) {
        case 'Runtime.consoleAPICalled':
            bucket.console.push(`[${p.type}] ${p.args.map((a) => a.value ?? a.description ?? a.type).join(' ')}`);
            break;
        case 'Runtime.exceptionThrown':
            bucket.exceptions.push(p.exceptionDetails.exception?.description ?? p.exceptionDetails.text);
            break;
        case 'Log.entryAdded':
            if (p.entry.level === 'error') bucket.console.push(`[log:error] ${p.entry.text}`);
            break;
        case 'Network.responseReceived':
            bucket.responses.push({ status: p.response.status, url: p.response.url });
            break;
        case 'Network.loadingFailed':
            bucket.failed.push(`${p.errorText} ${p.type} ${p.request?.url ?? ''}`);
            break;
    }
});

const send = (method, params = {}) => new Promise((resolve, reject) => {
    const id = nextId++;
    const timer = setTimeout(() => { pending.delete(id); reject(new Error(`${method} timed out`)); }, 30000);
    pending.set(id, (m) => { clearTimeout(timer); resolve(m); });
    socket.send(JSON.stringify({ id, method, params }));
});

await send('Runtime.enable');
await send('Log.enable');
await send('Network.enable');
await send('Page.enable');

// `useTheme` and `Strings` read all three of these from localStorage at module load, before React's
// first paint, so they have to be in place before the document runs rather than set afterwards —
// flipping the attribute post-load would photograph a palette the app never actually booted into.
//
// ⚠ LOCALE is the one that is easy to forget and expensive to forget. Norwegian is the app's true
// default — `resolveLocale()` is stored, then the browser's languages, then `'no'` — but headless
// Chrome reports `en-US`, so it hits the *middle* branch and this harness photographs an English app
// that the household never sees. Every run of this script was English for that reason, and a
// truncation defect in a Norwegian string went unseen through all of them. Pass `LOCALE=no` for
// anything about what a person reads.
if (process.env.THEME || process.env.SURFACE || process.env.LOCALE) {
    const seed = [
        process.env.THEME ? `localStorage.setItem('home-theme', '${process.env.THEME}');` : '',
        process.env.SURFACE ? `localStorage.setItem('home-surface', '${process.env.SURFACE}');` : '',
        process.env.LOCALE ? `localStorage.setItem('home-locale', '${process.env.LOCALE}');` : '',
    ].join('');
    await send('Page.addScriptToEvaluateOnNewDocument', { source: seed });
    console.log(
        `theme=${process.env.THEME ?? 'default'} surface=${process.env.SURFACE ?? 'default'} ` +
        `locale=${process.env.LOCALE ?? "browser's, which is en-US here"}`);
}

// The member picker is the only anonymous surface. Everything past it needs the session cookie the
// app mints at sign-in, so pass one in to see the screens a signed-in household actually gets.
if (process.env.COOKIE) {
    const [name, ...rest] = process.env.COOKIE.split('=');
    await send('Network.setCookie', {
        name: name.trim(),
        value: rest.join('='),
        domain: 'localhost',
        path: '/',
        httpOnly: true,
    });
    console.log(`signed in as the holder of ${name.trim()}`);
}

const report = [];
for (const spec of ROUTES) {
    const [name, path, size] = spec.split('|');
    const [width, height] = size.split(',').map(Number);
    bucket = { console: [], exceptions: [], responses: [], failed: [] };

    await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width < 500 });
    await send('Page.navigate', { url: BASE + path });
    await sleep(SETTLE);

    const probe = await send('Runtime.evaluate', {
        returnByValue: true,
        expression: `(() => {
            const root = document.getElementById('root');
            return {
                title: document.title,
                present: !!root,
                childCount: root ? root.childElementCount : 0,
                innerLength: root ? root.innerHTML.length : 0,
                text: root ? root.innerText.replace(/\\n{2,}/g, '\\n').slice(0, 900) : '',
                lang: document.documentElement.lang,
                buttons: [...document.querySelectorAll('button,a[href]')].slice(0, 25)
                    .map(e => (e.innerText || e.getAttribute('aria-label') || '').trim()).filter(Boolean),
            };
        })()`,
    });
    const dom = probe.result?.result?.value ?? { error: JSON.stringify(probe).slice(0, 300) };

    const shot = await send('Page.captureScreenshot', { format: 'png' });
    if (shot.result?.data) writeFileSync(join(OUT, `${name}.png`), Buffer.from(shot.result.data, 'base64'));

    const html = await send('Runtime.evaluate', { returnByValue: true, expression: 'document.documentElement.outerHTML' });
    writeFileSync(join(OUT, `${name}.html`), html.result?.result?.value ?? '');

    report.push({ name, path, size, dom, ...bucket });
}

for (const r of report) {
    const bad = r.responses.filter((x) => x.status >= 400);
    console.log(`\n=============== ${r.name}  ${r.path}  @${r.size}`);
    console.log(`  title      : ${JSON.stringify(r.dom.title)}   lang=${r.dom.lang}`);
    console.log(`  #root      : present=${r.dom.present} children=${r.dom.childCount} htmlLength=${r.dom.innerLength}`);
    console.log(`  VERDICT    : ${r.dom.childCount > 0 ? 'REACT MOUNTED' : 'ROOT EMPTY — nothing rendered'}`);
    if (r.dom.buttons?.length) console.log(`  clickable  : ${r.dom.buttons.join(' | ')}`);
    if (r.dom.text) console.log(`  visible text:\n    ${r.dom.text.split('\n').join('\n    ')}`);
    console.log(`  requests   : ${r.responses.length} total, ${bad.length} >=400`);
    for (const b of bad.slice(0, 10)) console.log(`      ${b.status} ${b.url}`);
    if (r.failed.length) console.log(`  failed     :\n      ${[...new Set(r.failed)].slice(0, 8).join('\n      ')}`);
    if (r.exceptions.length) console.log(`  EXCEPTIONS :\n      ${r.exceptions.slice(0, 5).join('\n      ')}`);
    const errors = r.console.filter((c) => /error|warn/i.test(c));
    if (errors.length) console.log(`  console    :\n      ${errors.slice(0, 8).join('\n      ')}`);
}

console.log(`\nEvidence written to ${OUT}`);

// Exit non-zero so this can stand as a gate rather than a report. A route that mounted nothing is a
// failure even when every request returned 200 — that combination is exactly what the first run
// found, and a script that reports it and exits 0 would have let it through again.
const unmounted = report.filter((r) => !(r.dom.childCount > 0));
const crashed = report.filter((r) => r.exceptions.length > 0);
if (unmounted.length || crashed.length) {
    console.log(
        `\nFAIL: ${unmounted.length} route(s) rendered nothing, ` +
        `${crashed.length} threw an uncaught exception.`);
}
socket.close();
cleanup();
process.exit(unmounted.length || crashed.length ? 1 : 0);
