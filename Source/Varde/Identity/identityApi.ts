/*
 * ─────────────────────────────────────────────────────────────────────────────────────────────────
 * The three identity calls, and the pure functions that read their answers.
 * ─────────────────────────────────────────────────────────────────────────────────────────────────
 *
 * These are plain `fetch` calls rather than Arc commands and queries, mirroring the backend: see
 * `IdentityEndpoints.cs`. Signing in appends nothing to the event store — it only mints a cookie —
 * so modelling it as a command would put a credential in a command payload and a non-fact in the
 * log.
 *
 * The parsing is split out from the fetching on purpose. Everything that decides what the UI says
 * (`toCurrentMember`, `readSignInOutcome`) is a pure function of a status code and a parsed body,
 * and is specified under `for_identityApi/`. What is left over is the part that cannot be tested
 * without a server, and it is deliberately thin.
 */

import { Guid } from '@cratis/fundamentals';
import strings, { acceptLanguageHeader, getAcceptLanguage } from 'Strings';

import { MemberRole } from '../Household/MemberRole';
import { unreachableAfterMs } from '../queryReachState';

/** Who is currently signed in, as the frontend sees them. Mirrors `CurrentMember` on the server. */
export interface CurrentMember {
    /** The signed-in member's id. */
    memberId: Guid;
    /** What the member is shown as. */
    name: string;
    /** The member's picture — an avatar key such as `'fox'`. */
    avatar: string;
    /** What the member is allowed to do. */
    role: MemberRole;
}

/**
 * What came back from asking the server who the cookie names.
 *
 * **Three answers, not two, and `unknown` is the one this type exists for.** `undefined` used to
 * carry both "nobody is signed in" and "the server did not manage to tell me", which are opposite
 * instructions: the first says draw the member picker, the second must never say that. A wall tablet
 * handed the wrong one signs a parent out of a household that never signed her out.
 *
 * See `IdentityEndpoints.Me` for the server half — it answers `503` for exactly this, and the two
 * halves only work as a pair.
 */
export type CurrentMemberOutcome =
    /** The cookie names this member, and the household still knows them. */
    | { readonly kind: 'signed-in'; readonly member: CurrentMember }
    /** Nobody is signed in. **Settled** — the member picker is the correct screen. */
    | { readonly kind: 'anonymous' }
    /** The server did not say. Not a fact about the household, and never drawn as one. */
    | { readonly kind: 'unknown' };

/** What came back from an attempt to sign in. */
export type SignInOutcome =
    /** The cookie is minted and this is who it names. */
    | { readonly kind: 'signed-in'; readonly member: CurrentMember }
    /** 401. The PIN did not match, or the member does not exist — the server does not say which. */
    | { readonly kind: 'wrong-pin'; readonly message: string }
    /** 429. Too many failures; the server is refusing to check for a few minutes. */
    | { readonly kind: 'locked-out'; readonly message: string }
    /** The server could not be reached, or answered with something nobody planned for. */
    | { readonly kind: 'unavailable'; readonly message: string };

const identityRoot = `${import.meta.env.BASE_URL}api/identity`;

/**
 * Reads a role off the wire.
 *
 * Accepts both the numeric form (what `System.Text.Json` emits for a bare enum, and what the
 * generated Arc proxies declare) and the name form, so registering a `JsonStringEnumConverter` on
 * the backend later cannot silently turn every member into a role the UI does not recognise.
 *
 * @param value The `role` property as it arrived.
 * @returns The role, or {@link MemberRole.none} when it is not one this app knows.
 */
export const toMemberRole = (value: unknown): MemberRole => {
    if (typeof value === 'number') {
        return value === MemberRole.child ||
            value === MemberRole.parent ||
            value === MemberRole.administrator
            ? value
            : MemberRole.none;
    }

    if (typeof value === 'string') {
        switch (value.toLowerCase()) {
            case 'child':
                return MemberRole.child;
            case 'parent':
                return MemberRole.parent;
            case 'administrator':
                return MemberRole.administrator;
            default:
                return MemberRole.none;
        }
    }

    return MemberRole.none;
};

/**
 * Turns the body of `GET /api/identity/me`, or of a successful sign-in, into a member.
 *
 * @param payload The parsed response body.
 * @returns The member, or `undefined` when nobody is signed in.
 * @remarks
 * `/me` answers `200 null` rather than `401` when nobody is signed in — signing in is not an error
 * condition, it is the resting state of a wall tablet — so "no member" has to be read out of the
 * body rather than out of the status.
 */
export const toCurrentMember = (payload: unknown): CurrentMember | undefined => {
    if (!payload || typeof payload !== 'object') return undefined;

    const record = payload as Record<string, unknown>;
    const memberId = record.memberId;
    if (typeof memberId !== 'string' || !Guid.isGuid(memberId)) return undefined;

    return {
        memberId: Guid.parse(memberId),
        name: typeof record.name === 'string' ? record.name : '',
        avatar: typeof record.avatar === 'string' ? record.avatar : '',
        role: toMemberRole(record.role),
    };
};

/**
 * Decides what a `GET /api/identity/me` response means.
 *
 * @param status The HTTP status code.
 * @param payload The parsed response body.
 * @returns Who is signed in, or that the server could not say.
 * @remarks
 * **This function is the whole reason a status code is not collapsed to a boolean.** It used to be
 * `response.ok ? toCurrentMember(body) : undefined`, and that single expression is what turned a
 * two-second event-store reconnect into a household signed out until somebody walked over and
 * reloaded a kitchen tablet.
 *
 * The line it draws:
 *
 * - **`200`** — the server consulted the cookie *and* the household and is stating the result. A
 *   body naming a member is `signed-in`; a null body is `anonymous`, because signing in is not an
 *   error condition, it is the resting state of a wall tablet.
 * - **`401` / `403`** — the server looked at the credential and declined it. That is also a
 *   statement about who is signed in, and the honest reading is `anonymous`. `/me` is
 *   `AllowAnonymous` so neither should occur; if one does, the picker is still the right screen,
 *   and `production-reachability.sh` is the gate that catches an authorization policy answering
 *   this route.
 * - **anything else, including a `fetch` that never completed** — the server did not answer the
 *   question. `unknown`.
 *
 * ⚠ **Never widen the first branch and never narrow the last one.** A `500` and a `503` say *the
 * question was not answered*; a `200` with a null body says *the answer is nobody*. Reading the
 * first group as the second is the defect, and it reads perfectly plausibly as a tidy-up.
 */
export const readCurrentMemberOutcome = (
    status: number,
    payload: unknown,
): CurrentMemberOutcome => {
    if (status === 200) {
        const member = toCurrentMember(payload);
        return member ? { kind: 'signed-in', member } : { kind: 'anonymous' };
    }

    if (status === 401 || status === 403) {
        return { kind: 'anonymous' };
    }

    return { kind: 'unknown' };
};

/** How long to wait after the first unanswered attempt. */
export const firstProbeDelayMs = 1_000;

/**
 * The longest the app will ever go without asking again.
 *
 * Fifteen seconds rather than a give-up. The screen this backs off behind is a wall tablet in a
 * kitchen that nobody may touch until morning, so a schedule that stops is the original defect with
 * a longer fuse; and one `GET` every fifteen seconds against a home-server box is nothing.
 */
export const longestProbeDelayMs = 15_000;

/**
 * How long to wait before asking who is signed in again.
 *
 * @param unanswered How many consecutive attempts have gone unanswered. One after the first.
 * @returns The wait, in milliseconds.
 * @remarks
 * Doubling from one second to a fifteen-second ceiling. The shape is chosen against what is
 * actually happening on the other end: a Chronicle reconnect measured here lasted about two
 * seconds, so the first two attempts cover the ordinary case and nothing else ever runs — while a
 * real outage settles onto the ceiling instead of hammering a server that is trying to come back.
 *
 * ⚠ **A tap on *Try again* resets this to zero rather than advancing it.** A person asking is not
 * evidence that the house is further away than it was.
 */
export const nextProbeDelayMs = (unanswered: number): number =>
    Math.min(firstProbeDelayMs * 2 ** Math.max(unanswered - 1, 0), longestProbeDelayMs);

/** Pulls the server's own localized `{ message }` out of a failure body, if it sent one. */
const messageFrom = (payload: unknown): string | undefined => {
    if (!payload || typeof payload !== 'object') return undefined;
    const message = (payload as Record<string, unknown>).message;
    return typeof message === 'string' && message.length > 0 ? message : undefined;
};

/**
 * Decides what a sign-in response means.
 *
 * The server's message is preferred over ours for the two failures it knows about, because it is
 * the only one that can say *how long* a lockout has left — and "try again in 5 minutes" is a
 * countdown a child can act on, where "too many tries" is just a closed door.
 *
 * @param status The HTTP status code.
 * @param payload The parsed response body.
 * @returns What the picker should do next.
 */
export const readSignInOutcome = (status: number, payload: unknown): SignInOutcome => {
    if (status === 200) {
        const member = toCurrentMember(payload);
        return member
            ? { kind: 'signed-in', member }
            : { kind: 'unavailable', message: strings.identity.signIn.unavailable };
    }

    if (status === 401) {
        return {
            kind: 'wrong-pin',
            message: messageFrom(payload) ?? strings.identity.signIn.wrongPin,
        };
    }

    if (status === 429) {
        return {
            kind: 'locked-out',
            message: messageFrom(payload) ?? strings.identity.signIn.lockedOut,
        };
    }

    return {
        kind: 'unavailable',
        message: messageFrom(payload) ?? strings.identity.signIn.unavailable,
    };
};

/** Reads a response body as JSON, treating an empty or unparseable body as "nothing". */
const readBody = async (response: Response): Promise<unknown> => {
    try {
        return await response.json();
    } catch {
        return undefined;
    }
};

/**
 * The headers every identity call carries.
 *
 * `Accept-Language` is here for the same reason Arc's `httpHeadersCallback` exists: these are the
 * only calls in the app that do NOT go through Arc, and without it the sign-in failure message
 * would arrive in whatever language the server negotiated on its own while the chrome around it
 * stayed in the one the household chose.
 */
const headers = (): HeadersInit => ({
    Accept: 'application/json',
    'Content-Type': 'application/json',
    [acceptLanguageHeader]: getAcceptLanguage(),
});

/**
 * Asks the server who the cookie names.
 *
 * @returns The signed-in member, that nobody is, or that the server did not say.
 * @remarks
 * **The deadline is on the request rather than on the render**, which is the opposite of what
 * `useQueryReach` does, and deliberately so. That hook exists because Arc swallows a query's
 * rejection and leaves it reporting `isPerforming` for ever, so a clock in the component is the
 * only instrument left. This call is a plain `fetch`: it settles, and it settles with a status
 * code, so the app has the answer rather than having to time the silence. The one failure a status
 * code cannot describe is a server that accepts the socket and never replies — and the honest place
 * to bound that is the request itself, not a timer watching a spinner.
 *
 * `unreachableAfterMs` rather than a number of its own: "how long before this app says it cannot
 * reach the house" should have one value, and it is already written down next door.
 */
export const fetchCurrentMember = async (): Promise<CurrentMemberOutcome> => {
    try {
        const response = await fetch(`${identityRoot}/me`, {
            method: 'GET',
            headers: headers(),
            credentials: 'same-origin',
            signal: AbortSignal.timeout(unreachableAfterMs),
        });
        return readCurrentMemberOutcome(response.status, await readBody(response));
    } catch {
        return { kind: 'unknown' };
    }
};

/**
 * Attempts to sign a member in.
 * @param memberId The member tapped on the picker.
 * @param pin The digits typed on the keypad. Empty for a member who signs in without one.
 * @returns What happened.
 */
export const postSignIn = async (memberId: Guid, pin: string): Promise<SignInOutcome> => {
    try {
        const response = await fetch(`${identityRoot}/sign-in`, {
            method: 'POST',
            headers: headers(),
            credentials: 'same-origin',
            body: JSON.stringify({ memberId: memberId.toString(), pin }),
        });
        return readSignInOutcome(response.status, await readBody(response));
    } catch {
        return { kind: 'unavailable', message: strings.identity.signIn.unavailable };
    }
};

/**
 * Drops the cookie.
 * @remarks Failure is swallowed deliberately: the UI signs out locally either way, because a child
 * who taps "I am done" and is left looking at her own board would simply hand the tablet over
 * signed in.
 */
export const postSignOut = async (): Promise<void> => {
    try {
        await fetch(`${identityRoot}/sign-out`, {
            method: 'POST',
            headers: headers(),
            credentials: 'same-origin',
        });
    } catch {
        // Nothing to do and nothing to say — see the remark above.
    }
};
