import { describe, expect, it } from 'vitest';

/*
 * ─────────────────────────────────────────────────────────────────────────────────────────────────
 * The gate that stops the Norwegian tree rotting.
 * ─────────────────────────────────────────────────────────────────────────────────────────────────
 *
 * `Strings.ts` already catches one half of this at compile time: `translations` is typed
 * `Record<Locale, Strings>` with `Strings` derived from `en`, so a key present in `en/` and missing
 * from `no/` fails `tsc`. That check is one-directional and it is blind to a whole module.
 *
 * Two gaps it cannot see, both of which this spec closes:
 *
 *   1. A key left behind in `no/` after `en/` dropped it. TypeScript permits extra properties when
 *      a VARIABLE (rather than an object literal) is assigned to a type, so `no` can carry dead
 *      keys forever without a murmur — and dead keys are how a translator's next diff gets noisy
 *      enough to be skimmed.
 *
 *   2. A module file that exists in one folder and not the other. Both trees are read here FROM
 *      DISK with `import.meta.glob`, deliberately NOT through `en/index.ts` — an aggregator only
 *      lists what somebody remembered to wire up, so comparing aggregators would pass cleanly on
 *      exactly the module that was forgotten. Reading the directory means a file that exists is
 *      compared, wired or not.
 *
 * Values are never compared, only structure: a translation that happens to be identical in both
 * languages ('kr', 'Plikt', 'xp') is correct, not a defect.
 */

const enModules = import.meta.glob('../en/*.ts', { eager: true }) as Record<string, { default: Record<string, unknown> }>;
const noModules = import.meta.glob('../no/*.ts', { eager: true }) as Record<string, { default: Record<string, unknown> }>;

type LocaleModules = Record<string, Record<string, unknown>>;

/** `'../en/chores.ts'` → `'chores'`. */
const moduleName = (globKey: string): string =>
    globKey.substring(globKey.lastIndexOf('/') + 1).replace(/\.ts$/, '');

/** Reshapes a glob result into `{ moduleName: tree }`, dropping the `index.ts` aggregator. */
const toModules = (modules: Record<string, { default: Record<string, unknown> }>): LocaleModules => {
    const result: LocaleModules = {};
    for (const globKey of Object.keys(modules)) {
        const name = moduleName(globKey);
        if (name === 'index') continue;
        result[name] = modules[globKey].default;
    }
    return result;
};

/** `'object'`, or the primitive `typeof`. A string on one side and a branch on the other is a mismatch. */
const kindOf = (value: unknown): string =>
    value !== null && typeof value === 'object' ? 'object' : typeof value;

/**
 * Walks `a` against `b`, collecting readable descriptions of everything `b` is missing.
 *
 * `reportKindMismatch` is false on the second (no → en) pass so a leaf/branch disagreement is
 * reported once rather than from both directions.
 */
const collectMismatches = (
    path: string,
    a: unknown,
    b: unknown,
    aLabel: string,
    bLabel: string,
    out: string[],
    reportKindMismatch: boolean
): void => {
    const kindA = kindOf(a);
    const kindB = kindOf(b);

    if (kindA !== kindB) {
        if (reportKindMismatch) out.push(`${path}: ${kindA} in ${aLabel} but ${kindB} in ${bLabel}`);
        return;
    }

    if (kindA !== 'object') return;

    const objectA = a as Record<string, unknown>;
    const objectB = b as Record<string, unknown>;
    for (const key of Object.keys(objectA)) {
        const childPath = `${path}.${key}`;
        if (!(key in objectB)) {
            out.push(`${childPath} missing in ${bLabel}`);
            continue;
        }
        collectMismatches(childPath, objectA[key], objectB[key], aLabel, bLabel, out, reportKindMismatch);
    }
};

/** The `{placeholder}` names in a template, sorted so order does not matter. */
const placeholdersIn = (value: string): string[] =>
    [...value.matchAll(/\{(\w+)\}/g)].map(match => match[1]).sort();

/** Walks two trees in step, collecting leaves whose placeholder sets disagree. */
const collectPlaceholderMismatches = (path: string, a: unknown, b: unknown, out: string[]): void => {
    if (typeof a === 'string') {
        if (typeof b !== 'string') return; // a shape mismatch is reported by the walk above
        const inEn = placeholdersIn(a);
        const inNo = placeholdersIn(b);
        if (inEn.join() !== inNo.join()) out.push(`${path}: {${inEn}} in en/ but {${inNo}} in no/`);
        return;
    }

    if (a === null || typeof a !== 'object' || b === null || typeof b !== 'object') return;

    const objectA = a as Record<string, unknown>;
    const objectB = b as Record<string, unknown>;
    for (const key of Object.keys(objectA)) {
        collectPlaceholderMismatches(`${path}.${key}`, objectA[key], objectB[key], out);
    }
};

const en = toModules(enModules);
const no = toModules(noModules);

describe('when comparing en and no locales', () => {
    it('should find locale modules at all', () => {
        // A glob that silently resolves to nothing would make every assertion below pass vacuously,
        // which is the one failure mode a parity gate must not have.
        expect(Object.keys(en).length).toBeGreaterThan(0);
    });

    it('should have the same set of module files in en/ and no/', () => {
        const missing = [
            ...Object.keys(en).filter(name => !(name in no)).map(name => `${name} module missing in no/`),
            ...Object.keys(no).filter(name => !(name in en)).map(name => `${name} module missing in en/`),
        ];

        expect(missing).toEqual([]);
    });

    it('should have every en/ key present in no/ with the same shape', () => {
        const mismatches: string[] = [];
        for (const name of Object.keys(en)) {
            if (!(name in no)) continue; // module parity is asserted on its own above
            collectMismatches(name, en[name], no[name], 'en/', 'no/', mismatches, true);
        }

        expect(mismatches).toEqual([]);
    });

    it('should have every no/ key present in en/', () => {
        const mismatches: string[] = [];
        for (const name of Object.keys(no)) {
            if (!(name in en)) continue;
            collectMismatches(name, no[name], en[name], 'no/', 'en/', mismatches, false);
        }

        expect(mismatches).toEqual([]);
    });

    it('should use the same {placeholders} in both languages', () => {
        // A translation that drops `{level}` still has the right key and the right type, so both the
        // compiler and every check above pass — and the value simply disappears from the sentence
        // ("av veien til nivå" with nothing in front of it). The only thing that can see it is a
        // comparison of the placeholder sets.
        const mismatches: string[] = [];
        for (const name of Object.keys(en)) {
            if (!(name in no)) continue;
            collectPlaceholderMismatches(name, en[name], no[name], mismatches);
        }

        expect(mismatches).toEqual([]);
    });
});
