import strings, { format } from 'Strings';

import type { ChoreStatus } from './ChoreCard';

/*
 * ── One sentence, composed once ──────────────────────────────────────────────────────────────────
 *
 * A chore card says what it is in exactly one sentence, and this module is the only place that
 * sentence is built. `ChoreCard` puts it in the button's `aria-label`; the board's read-aloud
 * control speaks it. Both read it from here.
 *
 * ⚠ The alternative — and it is the one that arrives looking reasonable — is a second sentence
 * written for speech, because speech "wants a friendlier phrasing" or "should mention the kind".
 * That is two sentences obliged to agree forever, which is how they come to disagree: one gets a
 * new locale key, the other does not, and the child hears something the screen reader does not say
 * about the same card. `Planning/Decisions/DECIDED-D19-the-app-is-silent-the-board-is-not.md` rules
 * it out in as many words, and `for_choreUtterance/` fails the suite if a second caller of the
 * templates appears.
 *
 * The sentence itself is `NEURODIVERGENCE.md` §3.1's: declarative, no second person, and a Plikt
 * announces no money AT ALL rather than "0 kroner" — the reasoning for that lives on the locale
 * keys, which is where somebody about to reword it will be standing.
 */

/**
 * What a card needs to know about a chore in order to say what it is.
 *
 * Deliberately not `BoardCard` or `BoardEntry`: this is the design system, and a component here
 * must not learn the shape of one slice's read model. The four fields are exactly the ones the
 * sentence uses.
 */
export interface SpokenChore {
    /** What the chore is called on the board. */
    title: string;
    /** What it gives this member in experience, already scaled. */
    experience: number;
    /**
     * What it pays this member in whole kroner, or `undefined` for a Plikt.
     *
     * ⚠ `undefined` and `0` are different statements and the sentence branches on it. A Plikt
     * carries no money at all, so the spoken name must not mention money either — the voice and the
     * screen reader are the two channels a child who cannot read has, and neither may announce a
     * reward the screen deliberately withholds.
     */
    reward?: number;
    /** The one physical action that starts it, without its framing word — `open the door`. */
    firstMove?: string;
}

/**
 * The framing word around a first move — `First: open the door`.
 *
 * Supplied here rather than typed by a parent, so the cue reads as a cue in both languages and the
 * field cannot quietly become a second title. See the locale key's own note.
 *
 * @param firstMove The move as the household wrote it, or `undefined` when nobody wrote one.
 * @returns The framed cue, or `undefined` when there is no move.
 */
export const choreFirstMoveCue = (firstMove?: string): string | undefined =>
    firstMove ? format(strings.chores.card.firstMove, { move: firstMove }) : undefined;

/**
 * What a chore card says about itself, in one sentence.
 *
 * The first move is appended rather than templated into either branch, because it is already a
 * complete phrase with its own framing word and it is optional on both — four locale keys for one
 * suffix would be four sentences to keep in step.
 *
 * @param chore The chore, as the card knows it.
 * @returns The sentence, in the language currently being rendered.
 */
export const choreUtterance = ({ title, experience, reward, firstMove }: SpokenChore): string =>
    [
        reward === undefined
            ? format(strings.chores.card.completeActionWithoutReward, { title, experience })
            : format(strings.chores.card.completeAction, { title, experience, reward }),
        choreFirstMoveCue(firstMove),
    ]
        .filter(Boolean)
        .join(' ');

/**
 * Whether {@link choreUtterance} is still a true sentence about a card in this state.
 *
 * The sentence says «Ikke gjort ennå», so it is false of a chore that is done and false of one that
 * is not available yet — which is exactly why `ChoreCard` only carries it as an accessible name on
 * the interactive branch. Anything offering to speak the sentence is bound by the same rule, or the
 * app reads a struck-through card aloud as unfinished work.
 *
 * @param status What the card is doing right now.
 * @returns True when the sentence describes the card.
 */
export const choreUtteranceApplies = (status: ChoreStatus): boolean =>
    status !== 'done' && status !== 'locked';
