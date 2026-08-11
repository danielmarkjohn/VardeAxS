// Measure every text/background and boundary contrast pair in the Varde token system, across every
// look, both themes and both palettes.
//
// WHY THIS EXISTS: this project has already shipped four failing contrast pairs found in one pass,
// the worst at 3.86, and `tokens.css` carries three separate comment blocks recording colours that
// were chosen by eye and had to be corrected by measurement. A `Look` multiplies the surface area of
// that mistake by the number of looks: a pink authored by eye fails WCAG on a seven-year-old's
// screen, in a configuration nobody happened to open.
//
// It needs NO running stack, no Docker, no Mongo and no signed-in member. It loads `tokens.css` into
// a blank page, sets `data-theme` / `data-look` / `data-palette` on <html>, paints each token onto a
// probe element, composites it onto its real backdrop through a canvas — which is what forces
// `oklch()`, `color-mix()` and the relative-colour syntax in section 7 to resolve to sRGB — and
// computes the WCAG 2.x ratio. It exits non-zero on any pair under its floor.
//
// Same shape as scripts/measure-iconbutton.mjs — headless Chrome over the DevTools protocol, no new
// dependency.
//
// Usage:
//   node scripts/measure-contrast.mjs              # the whole matrix; exits 1 on any failure
//   node scripts/measure-contrast.mjs --control    # only the eight figures tokens.css states
//   node scripts/measure-contrast.mjs --separation # only the accent/member hue separation report
//   node scripts/measure-contrast.mjs --verbose    # every pair, not just the failures
//   CDP_PORT=9409 node scripts/measure-contrast.mjs

import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = Number(process.env.CDP_PORT ?? 9409);
const TOKENS = new URL('../Source/Varde/DesignSystem/tokens.css', import.meta.url);

const argv = new Set(process.argv.slice(2));
const CONTROL_ONLY = argv.has('--control');
const SEPARATION_ONLY = argv.has('--separation');
const VERBOSE = argv.has('--verbose');

const css = readFileSync(TOKENS, 'utf8');

/* ═══════════════════════════════════════════════════════════════════════════════════════════════
 * What a look may redefine, and the structural rule that keeps a look from being catastrophic.
 *
 * `html[data-look='x']` alone is (0,1,1), which BEATS `[data-theme='dark']` at (0,1,0) — so a look
 * authored light-only paints its light canvas underneath dark's light text. Measured before this
 * gate existed: 1.03:1, against 16.85:1 for the same pair with no look. Naming both attributes makes
 * a missing dark block fail SAFE: the selector simply does not match and the base dark palette
 * answers.
 *
 * So the rule is checked here rather than remembered: a look selector that omits `data-theme` fails
 * the gate by name, before a single ratio is measured.
 * ═══════════════════════════════════════════════════════════════════════════════════════════════ */
// ⚠ COMMENTS COME OUT FIRST, and the reason is that this gate caught itself. Section 8's own prose
// explains the specificity trap by quoting `html[data-look='rose']` — the unsafe form, deliberately,
// because that is the thing being warned about. A scanner that reads the file as CSS finds that
// quotation and reports the documentation as a violation. The first full run failed with
// "1 look selector(s) omit data-theme" pointing at the paragraph explaining why they must not.
// A gate that cannot tell code from the comment describing the code will be switched off the first
// time it cries wolf, and the wolf here is the one real structural rule in the design.
const withoutComments = source => source.replace(/\/\*[\s\S]*?\*\//g, ' ');

const code = withoutComments(css);

const selectorsIn = source => {
    const found = [];
    const pattern = /([^{}]+)\{/g;
    let match;
    while ((match = pattern.exec(source)) !== null) {
        const selector = match[1].trim().replace(/\s+/g, ' ');
        if (selector && !selector.startsWith('@')) found.push(selector);
    }
    return found;
};

const lookSelectors = selectorsIn(code).filter(selector => selector.includes('data-look'));

// Blåbær is the base — sections 3 and 4 — so it has no block of its own and cannot be discovered
// from a selector. It is named here so the matrix still measures it as a look rather than only as
// the no-look baseline; the two must agree, and a run where they disagree means something has
// started matching `[data-look]` that should not.
const BASE_LOOK = 'blueberry';

const declaredLooks = [
    ...new Set([
        BASE_LOOK,
        ...[...code.matchAll(/data-look\s*=\s*'([^']+)'/g)].map(match => match[1]),
    ]),
].sort();

const unsafeLookSelectors = lookSelectors.filter(selector =>
    selector
        .split(',')
        .map(part => part.trim())
        .filter(part => part.includes('data-look'))
        .some(part => !part.includes('data-theme'))
);

/* ═══════════════════════════════════════════════════════════════════════════════════════════════
 * The alias map, read out of the file rather than remembered.
 *
 * Section 2's `@theme inline` block is what the app actually resolves, and it is where the palette
 * composes with everything else: an alias reads `var(--home-x-lowered, var(--home-x))`, so the quiet
 * palette derives from whatever the look left behind. A browser drops `@theme` as an unknown at-rule,
 * so the harness has to reproduce that indirection itself — and reading it from the file rather than
 * hard-coding it is what stops the gate and the app drifting apart. A token deliberately kept OUT of
 * the palette (`--home-xp-track`, every `*-on`) has no `-lowered` in its alias and must not gain one
 * here by accident.
 * ═══════════════════════════════════════════════════════════════════════════════════════════════ */
const aliasFor = {};
for (const match of code.matchAll(/--color-home-([a-z0-9-]+):\s*(var\([^;]+\));/g)) {
    aliasFor[match[1]] = match[2].trim();
}

const expressionFor = token => aliasFor[token] ?? `var(--home-${token})`;

/* ═══════════════════════════════════════════════════════════════════════════════════════════════
 * The pair matrix.
 *
 * ⚠ NO PAIR IS TREATED AS LARGE TEXT. 16 px counts as large only at 18.66 px when bold, and a gate
 * that grants a 3:1 exemption by guessing a type size will grant it wrongly. Everything textual is
 * held to 4.5; only genuine non-text boundaries (WCAG 1.4.11) get 3.
 * ═══════════════════════════════════════════════════════════════════════════════════════════════ */
const MEMBER_HUES = ['sky', 'grass', 'sun', 'flame', 'ocean', 'berry', 'plum', 'honey'];
const STATUS_TONES = ['done', 'due', 'overdue', 'locked'];

const TEXTS = ['text-primary', 'text-secondary', 'text-tertiary'];
const PLAIN_SURFACES = ['canvas', 'surface', 'subtle', 'muted'];
const TINTS = [
    ...MEMBER_HUES.map(hue => `member-${hue}-soft`),
    ...STATUS_TONES.map(tone => `${tone}-soft`),
];

/*
 * ── WHAT GATES, AND WHAT IS ONLY REPORTED ────────────────────────────────────────────────────────
 *
 * A gate that is red the day it lands gets switched off, and then it protects nothing. Two classes
 * of pair are measured and printed but do NOT fail the build, and each is here with its reason
 * rather than as a quiet omission:
 *
 *   · TEXT ON `--home-muted`. Its own token comment calls it "dividers, chip fills, disabled fills".
 *     WCAG 1.4.3 exempts text in an inactive control, and `tokens.css`'s own analysis of
 *     `--home-text-tertiary` enumerated the surfaces it must clear and deliberately did not include
 *     this one. It reads 4.26 light / 4.35 dark today, and whether that matters depends on whether a
 *     chip using it ever carries live text — a component question this file cannot answer.
 *
 *   · `border-default` and `border-strong`. WCAG 1.4.11 asks 3:1 of a boundary REQUIRED to identify
 *     a component or its state. These two are hairlines on surfaces already separated by fill and
 *     shadow; they read 1.28–2.74 and always have. `border-focus` is the one border WCAG is
 *     unambiguous about, and it IS gated — it clears comfortably in every configuration.
 *
 * Everything else gates. ⚠ Do not add to this list to make a run go green: the point of the split is
 * that a LOOK can never introduce a failure, and a look touches the accent ramp and the paper, both
 * of which are fully gated.
 */
const pairs = [];
for (const text of TEXTS) {
    for (const background of [...PLAIN_SURFACES, ...TINTS]) {
        pairs.push({
            foreground: text,
            background,
            floor: 4.5,
            kind: 'text',
            gate: background !== 'muted',
        });
    }
}
pairs.push({ foreground: 'primary-on', background: 'primary-500', floor: 4.5, kind: 'text', gate: true });
pairs.push({ foreground: 'primary-on', background: 'primary-600', floor: 4.5, kind: 'text', gate: true });
for (const background of ['xp-track', 'canvas', 'surface']) {
    pairs.push({ foreground: 'xp-edge', background, floor: 3, kind: 'boundary', gate: true });
}
for (const border of ['border-focus', 'border-default', 'border-strong']) {
    for (const background of ['canvas', 'surface']) {
        pairs.push({
            foreground: border,
            background,
            floor: 3,
            kind: 'boundary',
            gate: border === 'border-focus',
        });
    }
}

/*
 * ── ONE RECORDED PRE-EXISTING FAILURE ────────────────────────────────────────────────────────────
 *
 * Found by this gate on its first run, and it has nothing to do with looks: it fails identically
 * with no look applied.
 *
 * `--home-text-tertiary` on `--home-member-honey-soft` in DARK reads 4.28 against a floor of 4.5.
 * The token's own comment in section 3 records a careful audit of this exact token across "every
 * light background this token can sit on" — sixteen of them — and that audit was LIGHT ONLY. Dark's
 * tinted surfaces are `rgba(…, 0.14)` washes composited over the card, and were never measured this
 * way. Honey is the lightest of the eight member hues, so it lifts the card furthest and lands
 * closest to the quiet ink.
 *
 * It is recorded rather than fixed because the fix is a change to a global text token that every
 * dark screen in the app is drawn with, which is a decision for the owner and not a side effect of
 * adding looks. The gate holds it at "must not get worse", so a look that made it worse would still
 * fail. Removing the entry once it is fixed is what the "baseline cleared" line below is for.
 */
const BASELINE = [
    { foreground: 'text-tertiary', background: 'member-honey-soft', theme: 'dark', ratio: 4.26 },
];

const baselineFor = (result, theme) =>
    BASELINE.find(
        entry =>
            entry.foreground === result.foreground &&
            entry.background === result.background &&
            entry.theme === theme
    );

/* The figures tokens.css writes into its own comments. A gate that cannot reproduce a number already
 * known is decoration — this is the instrument's positive control, and it runs with NO look applied,
 * because those numbers were measured before any look existed. */
const CONTROL = [
    { foreground: 'text-tertiary', background: 'surface', theme: 'light', stated: 5.53 },
    { foreground: 'text-tertiary', background: 'canvas', theme: 'light', stated: 5.08 },
    { foreground: 'text-tertiary', background: 'subtle', theme: 'light', stated: 4.78 },
    { foreground: 'text-tertiary', background: 'member-plum-soft', theme: 'light', stated: 4.61 },
    { foreground: 'xp-edge', background: 'xp-track', theme: 'light', stated: 6.05 },
    { foreground: 'xp-edge', background: 'surface', theme: 'light', stated: 7.48 },
    { foreground: 'xp-edge', background: 'xp-track', theme: 'dark', stated: 3.08 },
    { foreground: 'xp-edge', background: 'canvas', theme: 'dark', stated: 4.15 },
];

/* ═══════════════════════════════════════════════════════════════════════════════════════════════
 * Chrome.
 * ═══════════════════════════════════════════════════════════════════════════════════════════════ */
const profile = mkdtempSync(join(tmpdir(), 'varde-contrast-'));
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

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
let cleaned = false;
const cleanup = () => {
    if (cleaned) return;
    cleaned = true;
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
            const page = list.find(target => target.type === 'page');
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
        pending.set(id, message => {
            clearTimeout(timer);
            resolve(message);
        });
        socket.send(JSON.stringify({ id, method, params }));
    });

await send('Runtime.enable');
await send('Page.enable');

const evaluate = async expression => {
    const result = await send('Runtime.evaluate', {
        returnByValue: true,
        awaitPromise: true,
        expression,
    });
    if (result.result?.exceptionDetails) {
        throw new Error(
            'page threw: ' +
                JSON.stringify(result.result.exceptionDetails).slice(0, 600)
        );
    }
    return result.result?.result?.value;
};

/* ═══════════════════════════════════════════════════════════════════════════════════════════════
 * The harness that runs inside the page.
 *
 * ⚠ COMPOSITING IS NOT OPTIONAL, AND IT IS WHERE A NAIVE HARNESS GOES WRONG. Half of the dark
 * theme's tinted surfaces are `rgba(…, 0.14)` — every member soft tint and every status soft tint.
 * "Contrast against a translucent colour" is not a quantity; only the composite over the real
 * backdrop is. So every background is painted onto its actual stack (device → canvas → card) before
 * anything is read, and a tint is measured over BOTH canvas and surface with the worse of the two
 * reported, because a card tint appears on both.
 *
 * ⚠ AND AN UNRESOLVED TOKEN MUST FAIL LOUDLY. A `var()` naming a property nothing defines makes the
 * whole declaration invalid at computed-value time, which for `background-color` is `transparent` —
 * so a look that forgets a token would otherwise be measured as fully transparent and score whatever
 * the layer beneath it scores, which is usually a pass. `resolve()` reports that case by name.
 * ═══════════════════════════════════════════════════════════════════════════════════════════════ */
const HARNESS = `
window.__varde = (() => {
    const probe = document.createElement('div');
    document.body.appendChild(probe);

    const canvas = document.createElement('canvas');
    canvas.width = 1;
    canvas.height = 1;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });

    const root = document.documentElement;

    // Let CSS resolve the var() chain, then hand the browser's own answer to the canvas.
    const computedOf = expression => {
        probe.style.backgroundColor = '';
        probe.style.backgroundColor = expression;
        return getComputedStyle(probe).backgroundColor;
    };

    // Paint the stack bottom-up and read the pixel. Every layer is a resolved colour string.
    const paint = layers => {
        ctx.clearRect(0, 0, 1, 1);
        for (const layer of layers) {
            ctx.fillStyle = layer;
            ctx.fillRect(0, 0, 1, 1);
        }
        const data = ctx.getImageData(0, 0, 1, 1).data;
        return [data[0], data[1], data[2], data[3]];
    };

    const relativeLuminance = ([r, g, b]) => {
        const channel = value => {
            const v = value / 255;
            return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
        };
        return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
    };

    const ratio = (a, b) => {
        const la = relativeLuminance(a);
        const lb = relativeLuminance(b);
        const lighter = Math.max(la, lb);
        const darker = Math.min(la, lb);
        return (lighter + 0.05) / (darker + 0.05);
    };

    const srgbToOklch = ([r, g, b]) => {
        const lin = value => {
            const v = value / 255;
            return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
        };
        const R = lin(r), G = lin(g), B = lin(b);
        const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B);
        const m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B);
        const s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B);
        const L = 0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s;
        const A = 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s;
        const Bb = 0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s;
        const C = Math.sqrt(A * A + Bb * Bb);
        let H = (Math.atan2(Bb, A) * 180) / Math.PI;
        if (H < 0) H += 360;
        return { l: L, c: C, h: H };
    };

    const configure = ({ theme, look, palette }) => {
        root.setAttribute('data-theme', theme);
        if (look) root.setAttribute('data-look', look);
        else root.removeAttribute('data-look');
        if (palette) root.setAttribute('data-palette', palette);
        else root.removeAttribute('data-palette');
    };

    // A resolved colour, or a named failure. Transparent is only ever a legitimate answer for a
    // token that is genuinely transparent, and none of the ones measured here is.
    const resolve = expression => {
        const computed = computedOf(expression);
        if (!computed || computed === 'rgba(0, 0, 0, 0)') {
            return { ok: false, computed: computed || '(empty)' };
        }
        return { ok: true, computed };
    };

    return { configure, resolve, paint, ratio, srgbToOklch };
})();
true;
`;

const setup = `
(() => {
    const style = document.createElement('style');
    style.textContent = ${JSON.stringify(css)};
    document.head.appendChild(style);
    return true;
})()
`;

await evaluate(setup);
await evaluate(HARNESS);

/* ═══════════════════════════════════════════════════════════════════════════════════════════════
 * Measuring.
 * ═══════════════════════════════════════════════════════════════════════════════════════════════ */
const measure = async (config, wanted) => {
    const expressions = {};
    for (const pair of wanted) {
        expressions[pair.foreground] = expressionFor(pair.foreground);
        expressions[pair.background] = expressionFor(pair.background);
    }
    expressions.canvas = expressionFor('canvas');
    expressions.surface = expressionFor('surface');

    const script = `
    (() => {
        const api = window.__varde;
        api.configure(${JSON.stringify(config)});
        const expressions = ${JSON.stringify(expressions)};
        const pairs = ${JSON.stringify(wanted)};

        const resolved = {};
        const unresolved = [];
        for (const [token, expression] of Object.entries(expressions)) {
            const answer = api.resolve(expression);
            if (!answer.ok) unresolved.push({ token, expression, computed: answer.computed });
            else resolved[token] = answer.computed;
        }

        const device = ${JSON.stringify(config.theme === 'dark' ? '#000000' : '#FFFFFF')};
        const results = [];
        for (const pair of pairs) {
            if (!resolved[pair.foreground] || !resolved[pair.background]) continue;

            // The background painted onto every stack it can legitimately sit on.
            const stacks = pair.background === 'canvas' || pair.background === 'surface'
                ? [{ over: 'device', layers: [device, resolved[pair.background]] }]
                : [
                      { over: 'canvas', layers: [device, resolved.canvas, resolved[pair.background]] },
                      {
                          over: 'surface',
                          layers: [device, resolved.canvas, resolved.surface, resolved[pair.background]],
                      },
                  ];

            let worst;
            for (const stack of stacks) {
                const background = api.paint(stack.layers);
                const foreground = api.paint([...stack.layers, resolved[pair.foreground]]);
                const value = api.ratio(foreground, background);
                if (!worst || value < worst.value) worst = { value, over: stack.over };
            }

            results.push({
                foreground: pair.foreground,
                background: pair.background,
                floor: pair.floor,
                kind: pair.kind,
                gate: pair.gate !== false,
                ratio: Math.round(worst.value * 100) / 100,
                over: worst.over,
            });
        }

        return { results, unresolved };
    })()
    `;

    return evaluate(script);
};

const separation = async config => {
    const script = `
    (() => {
        const api = window.__varde;
        api.configure(${JSON.stringify(config)});
        const device = ${JSON.stringify(config.theme === 'dark' ? '#000000' : '#FFFFFF')};
        const read = expression => {
            const answer = api.resolve(expression);
            if (!answer.ok) return undefined;
            return api.srgbToOklch(api.paint([device, answer.computed]));
        };
        const accent = read(${JSON.stringify(expressionFor('primary-500'))});
        const hues = ${JSON.stringify(MEMBER_HUES)};
        const others = [];
        for (const hue of hues) {
            const value = read('var(--home-member-' + hue + '-fill)');
            if (value) others.push({ name: hue, ...value });
        }
        for (const tone of ${JSON.stringify(STATUS_TONES)}) {
            const value = read('var(--home-' + tone + '-fill)');
            if (value) others.push({ name: tone, ...value });
        }
        if (!accent) return undefined;
        const distances = others.map(other => {
            let delta = Math.abs(other.h - accent.h) % 360;
            if (delta > 180) delta = 360 - delta;
            return { name: other.name, hue: other.h, chroma: other.c, delta };
        }).sort((a, b) => a.delta - b.delta);
        return { accent, distances };
    })()
    `;
    return evaluate(script);
};

/* ═══════════════════════════════════════════════════════════════════════════════════════════════
 * Reporting.
 * ═══════════════════════════════════════════════════════════════════════════════════════════════ */
const fail = [];
const note = message => console.log(message);

note('');
note(`tokens.css            : ${css.split('\n').length} lines`);
note(`looks declared        : ${declaredLooks.length ? declaredLooks.join(', ') : '(none yet)'}`);
note(`look selectors        : ${lookSelectors.length}`);

if (unsafeLookSelectors.length) {
    note('');
    note('  ✗ LOOK SELECTOR DOES NOT NAME data-theme — this is the catastrophic one.');
    note('    `html[data-look=x]` alone is (0,1,1) and BEATS `[data-theme=dark]` at (0,1,0), so a');
    note('    look authored light-only paints its light canvas under dark\'s light text.');
    for (const selector of unsafeLookSelectors) note(`      ${selector}`);
    fail.push(`${unsafeLookSelectors.length} look selector(s) omit data-theme`);
}

if (SEPARATION_ONLY || VERBOSE) {
    note('');
    note('── Accent separation from the thirteen identity and status hues (OKLCH) ──');
    for (const look of [undefined, ...declaredLooks]) {
        for (const theme of ['light', 'dark']) {
            const answer = await separation({ theme, look, palette: undefined });
            if (!answer) continue;
            const nearest = answer.distances[0];
            note(
                `  ${String(look ?? '(none)').padEnd(10)} ${theme.padEnd(6)}` +
                    ` accent H=${answer.accent.h.toFixed(1).padStart(5)} C=${answer.accent.c.toFixed(3)}` +
                    `  nearest ${nearest.name.padEnd(7)} Δ=${nearest.delta.toFixed(1).padStart(5)}°` +
                    ` (C=${nearest.chroma.toFixed(3)})`
            );
        }
    }
}

if (SEPARATION_ONLY) {
    socket.close();
    cleanup();
    process.exit(fail.length ? 1 : 0);
}

/* ═══════════════════════════════════════════════════════════════════════════════════════════════
 * Blåbær must be the base, token for token.
 *
 * Section 8 restates the fourteen tokens under `[data-look='blueberry']` even though sections 3 and
 * 4 already define exactly those values, and that duplication exists for one reason: `LookPicker`
 * paints each swatch by putting `data-look` on the swatch, so a look with no block of its own shows
 * whatever `<html>` is currently wearing. Photographed with Rose active, the Blueberry swatch was
 * pink.
 *
 * A second copy of fourteen values is a second thing that can drift, so it is checked rather than
 * trusted. This is the cheap half of the deal that made the duplication acceptable.
 * ═══════════════════════════════════════════════════════════════════════════════════════════════ */
const LOOK_CONTRACT = [
    'primary-50', 'primary-100', 'primary-200', 'primary-300', 'primary-400',
    'primary-500', 'primary-600', 'primary-700', 'primary-800', 'primary-900',
    'primary-on', 'canvas', 'surface', 'subtle',
];

const resolveAll = async (config, tokens) => {
    const script = `
    (() => {
        const api = window.__varde;
        api.configure(${JSON.stringify(config)});
        const out = {};
        for (const token of ${JSON.stringify(tokens)}) {
            const answer = api.resolve('var(--home-' + token + ')');
            out[token] = answer.ok ? answer.computed : '(unresolved)';
        }
        return out;
    })()
    `;
    return evaluate(script);
};

note('');
note('── Blåbær is the base, token for token ──');
let driftCount = 0;
for (const theme of ['light', 'dark']) {
    const base = await resolveAll({ theme, look: undefined, palette: undefined }, LOOK_CONTRACT);
    const named = await resolveAll({ theme, look: BASE_LOOK, palette: undefined }, LOOK_CONTRACT);
    const drifted = LOOK_CONTRACT.filter(token => base[token] !== named[token]);
    note(
        `  ${theme.padEnd(6)} ${LOOK_CONTRACT.length} tokens  ` +
            (drifted.length ? `✗ ${drifted.length} disagree` : '✓ identical')
    );
    for (const token of drifted) {
        driftCount++;
        note(`      ${token}: base ${base[token]}  vs  [data-look=blueberry] ${named[token]}`);
    }
}
if (driftCount) {
    fail.push(
        `${driftCount} token(s) differ between the base palette and [data-look='blueberry'] — ` +
            'the swatch would lie about what tapping Blåbær does'
    );
}

note('');
note('── Positive control: the figures tokens.css states in its own comments ──');
note('   A gate that cannot reproduce a number already known is decoration.');
let controlMismatches = 0;
for (const entry of CONTROL) {
    const answer = await measure(
        { theme: entry.theme, look: undefined, palette: undefined },
        [{ foreground: entry.foreground, background: entry.background, floor: 0, kind: 'control' }]
    );
    const measured = answer.results[0];
    if (!measured) {
        note(`  ✗ ${entry.foreground} on ${entry.background} (${entry.theme}) — did not resolve`);
        controlMismatches++;
        fail.push('positive control did not resolve');
        continue;
    }
    const delta = Math.abs(measured.ratio - entry.stated);
    const mark = delta < 0.005 ? '=' : delta <= 0.05 ? '~' : '!';
    if (mark !== '=') controlMismatches++;
    note(
        `  ${mark} ${(entry.foreground + ' on ' + entry.background).padEnd(38)}` +
            ` ${entry.theme.padEnd(6)} stated ${String(entry.stated).padStart(5)}` +
            `  measured ${String(measured.ratio).padStart(5)}`
    );
}
note(
    `   ${CONTROL.length - controlMismatches} of ${CONTROL.length} reproduce exactly.` +
        ' `~` is a stale figure in the comment, `!` is the instrument disagreeing.'
);

if (CONTROL.length - controlMismatches === 0) {
    fail.push('the instrument reproduced NONE of the known figures — do not trust any result below');
}

if (CONTROL_ONLY) {
    socket.close();
    cleanup();
    process.exit(fail.length ? 1 : 0);
}

note('');
note('── The matrix ──');
const looksToRun = [undefined, ...declaredLooks];
const failures = [];
const advisories = [];
const baselineHits = [];
const baselineCleared = new Set();
let measured = 0;
let unresolvedTotal = 0;

for (const look of looksToRun) {
    for (const theme of ['light', 'dark']) {
        for (const palette of [undefined, 'lowStimulus']) {
            const answer = await measure({ theme, look, palette }, pairs);
            const label =
                `${String(look ?? '(none)').padEnd(10)} ${theme.padEnd(6)}` +
                ` ${(palette ?? 'standard').padEnd(12)}`;

            for (const entry of answer.unresolved) {
                unresolvedTotal++;
                failures.push({
                    label,
                    text: `UNRESOLVED ${entry.token} → ${entry.expression} = ${entry.computed}`,
                });
            }

            measured += answer.results.length;

            const gated = answer.results.filter(result => result.gate);
            const under = gated.filter(result => result.ratio < result.floor);
            for (const result of under) {
                const known = baselineFor(result, theme);
                if (known && result.ratio >= known.ratio) {
                    baselineHits.push({ label, result, known });
                } else {
                    failures.push({
                        label,
                        text:
                            `${result.ratio} < ${result.floor}  ${result.foreground} on ` +
                            `${result.background} (over ${result.over})` +
                            (known ? `  — WORSE than the recorded baseline ${known.ratio}` : ''),
                    });
                }
            }
            for (const entry of BASELINE) {
                if (entry.theme !== theme) continue;
                const now = answer.results.find(
                    result =>
                        result.foreground === entry.foreground &&
                        result.background === entry.background
                );
                if (now && now.ratio >= now.floor) baselineCleared.add(
                    `${entry.foreground} on ${entry.background} (${theme}) now ${now.ratio}`
                );
            }

            for (const result of answer.results.filter(r => !r.gate && r.ratio < r.floor)) {
                advisories.push({ label, result });
            }

            const tightest = gated.reduce(
                (lowest, result) =>
                    !lowest || result.ratio - result.floor < lowest.ratio - lowest.floor
                        ? result
                        : lowest,
                undefined
            );

            note(
                `  ${label} ${String(gated.length).padStart(3)} gated` +
                    `  ${under.length ? '✗ ' + under.length + ' under floor' : '✓'}` +
                    (tightest
                        ? `   tightest ${tightest.foreground} on ${tightest.background}` +
                          ` = ${tightest.ratio} (floor ${tightest.floor}, over ${tightest.over})`
                        : '')
            );

            if (VERBOSE) {
                for (const result of answer.results) {
                    note(
                        `      ${result.gate ? ' ' : '~'}${String(result.ratio).padStart(6)} / ` +
                            `${String(result.floor).padEnd(4)}` +
                            ` ${result.foreground} on ${result.background} (over ${result.over})`
                    );
                }
            }
        }
    }
}

note('');
note(`measured ${measured} pairs across ${looksToRun.length * 4} configurations`);

if (advisories.length) {
    const kinds = new Map();
    for (const entry of advisories) {
        const key = `${entry.result.foreground} on ${entry.result.background}`;
        const seen = kinds.get(key) ?? { count: 0, low: Infinity, high: 0 };
        seen.count++;
        seen.low = Math.min(seen.low, entry.result.ratio);
        seen.high = Math.max(seen.high, entry.result.ratio);
        kinds.set(key, seen);
    }
    note('');
    note('── Reported, not gated ── (see the reasons beside the pair matrix)');
    for (const [key, seen] of kinds) {
        note(
            `  ${key.padEnd(42)} ${seen.low.toFixed(2)}–${seen.high.toFixed(2)}` +
                ` in ${seen.count} configuration(s)`
        );
    }
}

if (baselineHits.length) {
    const kinds = new Map();
    for (const entry of baselineHits) {
        const key =
            `${entry.result.foreground} on ${entry.result.background}` +
            ` (floor ${entry.result.floor}, baseline ${entry.known.ratio})`;
        kinds.set(key, (kinds.get(key) ?? 0) + 1);
    }
    note('');
    note('── Known, pre-existing, holding at the recorded baseline ──');
    for (const [key, count] of kinds) note(`  ${key} — ${count} configuration(s)`);
    note('  These fail identically with NO look applied. A look that made one worse would fail.');
}

if (baselineCleared.size) {
    note('');
    note('── A recorded baseline now passes — delete its BASELINE entry ──');
    for (const line of baselineCleared) note(`  ${line}`);
    fail.push('a BASELINE entry is stale: the pair it records now clears its floor');
}

if (failures.length) {
    note('');
    note('── Failures ──');
    for (const failure of failures) note(`  ${failure.label} ${failure.text}`);
    fail.push(`${failures.length} gated pair(s) under floor or unresolved`);
}
if (unresolvedTotal) {
    note('');
    note(`  ⚠ ${unresolvedTotal} token(s) did not resolve. A var() naming nothing is invalid at`);
    note('    computed-value time, which for background-color is transparent — so an unresolved');
    note('    token would otherwise score whatever sits beneath it and quietly pass.');
}

socket.close();
cleanup();

if (fail.length) {
    note('');
    for (const reason of fail) note(`FAILED: ${reason}`);
    process.exit(1);
}
note('');
note(
    baselineHits.length
        ? 'Every gated pair clears its floor, except the recorded pre-existing one above.'
        : 'Every gated pair clears its floor.'
);
process.exit(0);
