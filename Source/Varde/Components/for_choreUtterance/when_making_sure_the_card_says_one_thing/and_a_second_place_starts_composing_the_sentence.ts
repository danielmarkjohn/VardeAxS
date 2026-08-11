import { describe, expect, it } from 'vitest';

/*
 * ─────────────────────────────────────────────────────────────────────────────────────────────────
 * The gate that keeps the spoken card and the announced card the same card.
 * ─────────────────────────────────────────────────────────────────────────────────────────────────
 *
 * `DECIDED-D19` allows a member to tap and hear what a card says, and rules that there is exactly
 * ONE sentence: the card's accessible name, already written and already carrying the rule that a
 * Plikt announces no money. The failure it names is not a bug that can be found by reading — it is
 * a second composition, written later, for a good local reason, which then drifts. Nothing in a
 * type system can see two correct strings disagreeing.
 *
 * So the templates are treated as owned. `chores.card.completeAction` and its plikt twin may be
 * read in exactly one module, and every other reader has to go through `choreUtterance`.
 *
 * ⚠ Comment lines are stripped before the search, deliberately, and for the same reason
 * `for_specDiscipline` does it: this file, and the locale keys' own documentation, discuss the
 * templates by name. A gate that forbade writing down why it exists would delete its own reason.
 *
 * ⚠ The needle is assembled at runtime rather than written out, so this spec's source does not
 * match itself. Written whole it would be its own first violation.
 */

const sources = import.meta.glob(['../../../**/*.ts', '../../../**/*.tsx'], {
    eager: true,
    query: '?raw',
    import: 'default',
}) as Record<string, string>;

/** `chores.card.completeAction`, spelled out only at run time. */
const readOf = (key: string): string => ['chores', 'card', key].join('.');

const templates = [readOf('completeAction'), readOf('completeActionWithoutReward')];

/** The one module allowed to compose the sentence. */
const owner = 'Source/Varde/Components/choreUtterance.ts';

/**
 * Where this spec stands, so a glob key can be reported as a path a person can open.
 *
 * ⚠ Written out rather than derived. If the spec moves, the positive control below goes red and
 * says so — which is the correct failure, and better than a gate that quietly measures nothing.
 */
const specFolder = 'Source/Varde/Components/for_choreUtterance/when_making_sure_the_card_says_one_thing';

/** `'../../choreUtterance.ts'` → `'Source/Varde/Components/choreUtterance.ts'`. */
const resolve = (globKey: string): string => {
    const segments = specFolder.split('/');
    for (const segment of globKey.split('/')) {
        if (segment === '..') segments.pop();
        else if (segment !== '.') segments.push(segment);
    }
    return segments.join('/');
};

/** Drops line comments and block-comment bodies, which are allowed to name the templates. */
const withoutComments = (source: string): string =>
    source
        .split('\n')
        .filter(line => {
            const trimmed = line.trimStart();
            return !trimmed.startsWith('//') && !trimmed.startsWith('*') && !trimmed.startsWith('/*');
        })
        .join('\n');

const readersOfTheTemplates = Object.keys(sources)
    .filter(path => templates.some(template => withoutComments(sources[path]).includes(template)))
    .map(resolve)
    .sort();

describe('when making sure the card says one thing and a second place starts composing the sentence', () => {
    it('should have read the tree at all', () => {
        // A glob resolving to nothing would make every assertion below pass vacuously, which is the
        // one failure mode a structural gate must not have.
        expect(Object.keys(sources).length).toBeGreaterThan(100);
    });

    it('should be able to find the templates where they are known to be read', () => {
        // The positive control for the search itself. If this pattern cannot find the reader that is
        // definitely there, a clean result below would mean nothing at all.
        expect(readersOfTheTemplates).toContain(owner);
    });

    it('should let exactly one module compose what a chore card says', () => {
        expect(readersOfTheTemplates).toEqual([owner]);
    });
});
