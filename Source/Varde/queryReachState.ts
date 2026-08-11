/*
 * ─────────────────────────────────────────────────────────────────────────────────────────────────
 * Whether a query is still coming, or is never coming.
 * ─────────────────────────────────────────────────────────────────────────────────────────────────
 *
 * The query half of `commandProblems.ts`, and it exists for the opposite reason. A command that
 * fails at the transport arrives as an ordinary failed result — `Command.execute` wraps its own
 * fetch — so every screen can branch on it, and 26 of them do. A **query** that fails at the
 * transport arrives as nothing at all:
 *
 *     try {
 *         const queryResult = await performer(queryInstance, args);
 *         …
 *         setResult(withState);
 *     } catch {
 *         // Ignore
 *     } finally {
 *         queryScope.notifyPerformingCompleted();
 *     }
 *
 * — `node_modules/@cratis/arc.react/queries/useQuery.ts:76`–`85`. `setResult` sits inside the
 * `try`, so on a rejection the hook's state is never replaced and stays at
 * `QueryResultWithState.initial(defaultValue)`, whose positional arguments are
 * `isSuccess: true, isAuthorized: true, isValid: true, validationResults: [], hasExceptions: false,
 * exceptionMessages: [], isPerforming: true`
 * (`node_modules/@cratis/arc/queries/QueryResultWithState.ts:29`–`41`).
 *
 * ⚠ **The `finally` does not rescue it.** `notifyPerformingCompleted` updates the query *scope*, a
 * separate aggregate; it never touches the result object's own `isPerforming`. So the consumer is
 * left holding: data = the generated `defaultValue`, success = true, exceptions = none, performing =
 * true — permanently, with no timeout anywhere underneath it.
 *
 * ── Why a deadline is the only instrument available ──────────────────────────────────────────────
 *
 * Nothing distinguishable reaches the app on that path. There is no rejected promise to catch, no
 * flag that flips, no diagnostic on the result. The one observable difference between a query that
 * is answering slowly and a query that will never answer is **how long it has been saying
 * `isPerforming`**, so that is what this module reads. It is a claim about now rather than a verdict:
 * an answer that arrives late still moves the screen back to `answered`, and the notice disappears.
 *
 * ── What it deliberately does not do ─────────────────────────────────────────────────────────────
 *
 * It never classifies a server *verdict*. A query that came back refused, unauthorized or with
 * exceptions has answered, and what it said is the server's to say — already localized. This module
 * only ever separates *an answer* from *no answer*, which is the same line
 * `Rewards/Queue/payoutQueueState.ts`'s `classifySettlement` draws for a command, on the same
 * argument: `refused` and `unrecorded` are different facts about the world, and conflating them is
 * how a person acts on a state the app only guessed at.
 *
 * `Chores/Ceiling/weeklyCeilingState.ts`'s `isWaiting` is the same instinct one layer up — it
 * refuses to report an unanswered query as a zero. This is that idea given a clock, because a
 * refusal at least stops performing and the case here never does.
 */

/** How a query is doing, as a screen needs to know it. */
export type QueryReach =
    /** It came back. Whatever it said is the server's answer, and the screen draws it. */
    | 'answered'
    /** Still out, and not out long enough to be worth mentioning. */
    | 'waiting'
    /** Still out well past the point where an answer was due. The app has no answer and no error. */
    | 'unreachable';

/**
 * How long a query may stay out before a screen says the house is not answering.
 *
 * Eight seconds, and the number is a compromise between two costs that pull opposite ways. Every
 * client is on the same LAN as the server, so a healthy one-shot query answers in well under a
 * second and this never fires; a stopped server usually rejects the fetch immediately, so the wait
 * is pure dead time in front of somebody. Against that, the *wedged* server — accepting sockets,
 * answering nothing — is the case that genuinely needs the full budget, and a deadline short enough
 * to trip on a busy home server would cry wolf on a screen a seven-year-old reads every morning.
 *
 * ⚠ It is not a timeout. Nothing is cancelled and no request is abandoned — this only changes what
 * the screen is willing to claim while it waits. A late answer still lands and still wins.
 */
export const unreachableAfterMs = 8_000;

/**
 * How a query is doing, given how long it has been out.
 *
 * @param isWaiting Whether the screen is still short of something it needs.
 * @param waitedMs How long it has been short of it.
 * @param deadlineMs How long that is allowed to go on. Defaults to {@link unreachableAfterMs}.
 * @returns Which of the three states the screen is in.
 */
export const reachOf = (
    isWaiting: boolean,
    waitedMs: number,
    deadlineMs: number = unreachableAfterMs
): QueryReach => {
    // Checked first and on its own, so an answer that arrived after the deadline is an answer. The
    // opposite order would leave a screen that has its data insisting the house is unreachable.
    if (!isWaiting) return 'answered';

    return waitedMs >= deadlineMs ? 'unreachable' : 'waiting';
};
