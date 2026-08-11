// Measure the rendered box of every icon-only control in a running Varde.
//
// This exists because the accessibility audit could not settle the question from source:
// `IconButton` renders `px-0 aspect-square` over a `min-h-*` and states no width, and whether that
// yields a square or a 26 × 44 sliver depends on how the browser transfers an aspect ratio through
// a minimum in the other axis. Reading the spec gives an answer; only a viewport gives the number.
//
// Same shape as scripts/browser-check.mjs — headless Chrome over the DevTools protocol, no new
// dependency — because a second browser harness in a repository with no test browser would be a
// bigger change than the thing being measured.
//
// Usage:
//   node scripts/measure-iconbutton.mjs
//   COOKIE="$(…)" ROUTES='/ /house/today' node scripts/measure-iconbutton.mjs

import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, readFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const envFile = new URL('../.env', import.meta.url);
const settings = Object.fromEntries(
    (existsSync(envFile) ? readFileSync(envFile, 'utf8') : '')
        .split('\n')
        .map(line => line.trim())
        .filter(line => line && !line.startsWith('#') && line.includes('='))
        .map(line => [
            line.slice(0, line.indexOf('=')).trim(),
            line.slice(line.indexOf('=') + 1).trim(),
        ])
);
const APP_PORT = process.env.VARDE_APP_PORT ?? settings.VARDE_APP_PORT ?? '5000';
const BASE = process.env.BASE ?? `http://localhost:${APP_PORT}`;
const PORT = Number(process.env.CDP_PORT ?? 9337);
const SETTLE = Number(process.env.SETTLE ?? 6000);
const ROUTES = (process.env.ROUTES ?? '/').split(' ');

const profile = mkdtempSync(join(tmpdir(), 'varde-measure-'));
const chrome = spawn(
    CHROME,
    [
        '--headless',
        '--disable-gpu',
        '--no-sandbox',
        '--no-first-run',
        '--hide-scrollbars',
        `--remote-debugging-port=${PORT}`,
        `--user-data-dir=${profile}`,
        'about:blank',
    ],
    { stdio: 'ignore' }
);

const sleep = ms => new Promise(r => setTimeout(r, ms));
let done = false;
const cleanup = () => {
    if (done) return;
    done = true;
    try {
        chrome.kill('SIGKILL');
    } catch {
        /* already gone */
    }
    try {
        rmSync(profile, { recursive: true, force: true });
    } catch {
        /* disposable */
    }
};
process.on('exit', cleanup);

async function attach() {
    for (let attempt = 0; attempt < 60; attempt++) {
        try {
            const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
            const page = list.find(t => t.type === 'page');
            if (page) return page;
        } catch {
            /* port not open yet */
        }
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
socket.addEventListener('message', event => {
    const message = JSON.parse(event.data);
    if (message.id && pending.has(message.id)) {
        pending.get(message.id)(message);
        pending.delete(message.id);
    }
});
const send = (method, params = {}) =>
    new Promise((resolve, reject) => {
        const id = nextId++;
        const timer = setTimeout(() => {
            pending.delete(id);
            reject(new Error(`${method} timed out`));
        }, 30000);
        pending.set(id, m => {
            clearTimeout(timer);
            resolve(m);
        });
        socket.send(JSON.stringify({ id, method, params }));
    });

await send('Runtime.enable');
await send('Page.enable');

if (process.env.COOKIE) {
    const [name, ...rest] = process.env.COOKIE.split('=');
    await send('Network.enable');
    await send('Network.setCookie', {
        name: name.trim(),
        value: rest.join('='),
        domain: 'localhost',
        path: '/',
        httpOnly: true,
    });
}

// Every icon-only control is a `<button>` with an aria-label, no text, and `aspect-square`. The
// probe also plants one of each size next to the real ones, because a route only renders the sizes
// it happens to use and the question is about the component rather than about one screen.
const probe = `(() => {
    const read = (element, note) => {
        const box = element.getBoundingClientRect();
        return {
            note,
            label: element.getAttribute('aria-label') ?? '',
            width: Math.round(box.width * 100) / 100,
            height: Math.round(box.height * 100) / 100,
            classes: element.className,
        };
    };

    const rendered = [...document.querySelectorAll('button[aria-label]')]
        .filter(element => element.className.includes('aspect-square'))
        .map(element => read(element, 'rendered'));

    // A stand-in for each size, built from the class list the component composes, so the answer
    // does not depend on which sizes this particular route happens to show.
    const base = 'inline-flex items-center justify-center border-2 font-semibold whitespace-nowrap'
        + ' py-2 rounded-home-lg bg-transparent border-transparent text-home-primary-700 px-0'
        + ' aspect-square';
    const sizes = {
        sm: 'min-h-tap gap-2 text-home-body-s',
        md: 'min-h-tap gap-2.5 text-home-body',
        lg: 'min-h-tap-child gap-3 text-home-body-l',
        child: 'min-h-tap-child gap-3 text-home-title-s',
        kiosk: 'min-h-tap-kiosk gap-4 text-home-title-m',
    };
    const iconPx = { sm: 20, md: 22, lg: 26, child: 30, kiosk: 38 };

    const holder = document.createElement('div');
    document.body.append(holder);
    const planted = Object.entries(sizes).map(([size, sizeClasses]) => {
        const button = document.createElement('button');
        button.className = base + ' ' + sizeClasses;
        button.setAttribute('aria-label', size);
        button.innerHTML = '<svg width="' + iconPx[size] + '" height="' + iconPx[size] + '"></svg>';
        holder.append(button);
        return read(button, 'planted size=' + size);
    });
    holder.remove();

    return { rendered, planted, tapTokens: {
        tap: getComputedStyle(document.documentElement).getPropertyValue('--spacing-tap'),
        tapChild: getComputedStyle(document.documentElement).getPropertyValue('--spacing-tap-child'),
        tapKiosk: getComputedStyle(document.documentElement).getPropertyValue('--spacing-tap-kiosk'),
    } };
})()`;

const click = async label => {
    const result = await send('Runtime.evaluate', {
        returnByValue: true,
        expression: `(() => {
            const target = [...document.querySelectorAll('button,a[href]')].find(element =>
                (element.innerText || element.getAttribute('aria-label') || '').trim() === ${JSON.stringify(label)});
            if (!target) return 'no control reading ' + ${JSON.stringify(label)};
            target.click();
            return 'clicked ' + ${JSON.stringify(label)};
        })()`,
    });
    console.log(`  ${result.result?.result?.value}`);
    await sleep(1200);
};

// Signing in through the picker rather than with a minted cookie: the picker is the only anonymous
// surface, so this is also the only way in that needs nothing but the app itself.
if (process.env.SIGN_IN) {
    const [member, pin] = process.env.SIGN_IN.split(':');
    await send('Emulation.setDeviceMetricsOverride', {
        width: 1280,
        height: 800,
        deviceScaleFactor: 1,
        mobile: false,
    });
    await send('Page.navigate', { url: BASE + '/' });
    await sleep(SETTLE);
    console.log(`=============== signing in as ${member}`);
    await click(member);
    for (const digit of pin) await click(digit);
    await sleep(SETTLE);
}

for (const path of ROUTES) {
    await send('Emulation.setDeviceMetricsOverride', {
        width: 1280,
        height: 800,
        deviceScaleFactor: 1,
        mobile: false,
    });
    await send('Page.navigate', { url: BASE + path });
    await sleep(SETTLE);
    if (process.env.OPEN) await click(process.env.OPEN);

    const result = await send('Runtime.evaluate', { returnByValue: true, expression: probe });
    const value = result.result?.result?.value;
    console.log(`\n=============== ${path}`);
    if (!value) {
        console.log(JSON.stringify(result).slice(0, 400));
        continue;
    }
    console.log(`  tokens     : ${JSON.stringify(value.tapTokens)}`);
    console.log(`  found      : ${value.rendered.length} icon-only control(s) on this route`);
    for (const box of [...value.rendered, ...value.planted]) {
        const square = Math.abs(box.width - box.height) < 0.5 ? 'square' : 'NOT SQUARE';
        console.log(
            `    ${String(box.width).padStart(7)} x ${String(box.height).padEnd(7)} ${square.padEnd(10)} ` +
                `${box.note}  ${box.label}`
        );
    }
}

socket.close();
cleanup();
process.exit(0);
