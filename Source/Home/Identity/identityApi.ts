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

import { MemberRole } from '../Household/MemberId';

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

const identityRoot = '/api/identity';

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
        return value === MemberRole.child || value === MemberRole.parent || value === MemberRole.administrator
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
        return { kind: 'wrong-pin', message: messageFrom(payload) ?? strings.identity.signIn.wrongPin };
    }

    if (status === 429) {
        return { kind: 'locked-out', message: messageFrom(payload) ?? strings.identity.signIn.lockedOut };
    }

    return { kind: 'unavailable', message: messageFrom(payload) ?? strings.identity.signIn.unavailable };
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
    'Accept': 'application/json',
    'Content-Type': 'application/json',
    [acceptLanguageHeader]: getAcceptLanguage(),
});

/**
 * Asks the server who the cookie names.
 * @returns The signed-in member, or `undefined` when nobody is.
 */
export const fetchCurrentMember = async (): Promise<CurrentMember | undefined> => {
    try {
        const response = await fetch(`${identityRoot}/me`, {
            method: 'GET',
            headers: headers(),
            credentials: 'same-origin',
        });
        return response.ok ? toCurrentMember(await readBody(response)) : undefined;
    } catch {
        return undefined;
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
