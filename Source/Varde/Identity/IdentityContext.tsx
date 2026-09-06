/*
 * ─────────────────────────────────────────────────────────────────────────────────────────────────
 * Who is signed in, for the whole app.
 * ─────────────────────────────────────────────────────────────────────────────────────────────────
 *
 * React context rather than an Arc query, because identity is not a read model: it is what the
 * cookie says, and the server answers it from `HttpContext.User` rather than from Chronicle. Every
 * screen below this reads `member` and can assume it is there — the shell does not mount a screen
 * until it is.
 */

import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useRef,
    useState,
    type ReactNode,
} from 'react';

import type { Guid } from '@cratis/fundamentals';

import { IdentityUnreachable } from './IdentityUnreachable';
import {
    fetchCurrentMember,
    nextProbeDelayMs,
    postSignIn,
    postSignOut,
    type CurrentMember,
    type SignInOutcome,
} from './identityApi';

/** Where the app is in the "who is this" question. */
export type IdentityStatus =
    /** The first `/me` call is still out. Nothing may render yet — see the note on flicker below. */
    | 'checking'
    /** Nobody is signed in. The member picker owns the screen. */
    | 'anonymous'
    /** Somebody is signed in and {@link IdentityState.member} is set. */
    | 'signed-in'
    /**
     * The server could not say who is looking at the tablet, and the app is asking again.
     *
     * ⚠ **A consumer of {@link useIdentity} never sees this**, because {@link IdentityProvider}
     * draws {@link IdentityUnreachable} in place of its children while it holds. It is in the union
     * anyway, because the state is real and hiding it is how it got collapsed into `'anonymous'` in
     * the first place. Anything that ever does branch on `status` must not read *not `'checking'`*
     * as *resolved*.
     */
    | 'unknown';

/** What {@link useIdentity} hands back. */
export interface IdentityState {
    /** Where the app is in the "who is this" question. */
    status: IdentityStatus;
    /** The signed-in member. Set exactly when `status` is `'signed-in'`. */
    member?: CurrentMember;
    /**
     * Attempts a sign-in and adopts the member on success.
     * @param memberId The member tapped on the picker.
     * @param pin The digits typed. Empty for a member who signs in without one.
     * @returns The outcome, so the picker can show the failure it caused.
     */
    signIn: (memberId: Guid, pin: string) => Promise<SignInOutcome>;
    /** Drops the cookie and returns to the picker. */
    signOut: () => Promise<void>;
    /** Re-asks the server who the cookie names after authority or presence may have changed. */
    refresh: () => void;
}

const IdentityContext = createContext<IdentityState | undefined>(undefined);

/** Props for {@link IdentityProvider}. */
export interface IdentityProviderProps {
    children: ReactNode;
}

/**
 * Establishes who is signed in and keeps it there.
 *
 * The `'checking'` state is not a nicety. A wall tablet is signed in permanently (the cookie slides
 * for thirty days), so rendering the member picker while `/me` is in flight would flash the sign-in
 * screen at a child who is already signed in, every single time the tablet wakes — and she would
 * tap it, because it is the screen she has learned to tap.
 *
 * ── The fourth state, and why it had to be added ─────────────────────────────────────────────────
 *
 * The paragraph above was the whole design, and it had a hole the exact size of a Chronicle
 * reconnect. `/me` answered `500` while the event store was between connections; every non-2xx
 * became `undefined`; `undefined` means nobody; and a signed-in parent was dropped onto the member
 * picker, which in that same window reads «Ingen bor her ennå». The effect had `[]` dependencies,
 * so **it never asked again** — measured still on the picker twenty seconds after the outage
 * lifted, with no request ever reaching the server. Only a manual reload got the household back.
 *
 * Each of the three layers involved is fixed where it lives, because each was independently able to
 * cause it: the endpoint now answers `503` rather than letting the exception escape, the client
 * reads a status code instead of a boolean, and this effect asks again.
 *
 * ── Why this one does retry on a timer, when the rest of the app deliberately does not ───────────
 *
 * `NoAnswerScreen` carries the standing rule — *the recovery is a person tapping, and never a retry
 * loop* — and it is right for the screens it was written for. The reason is that a screen showing
 * *data* while it quietly re-queries looks identical whether it is working or not, which is how the
 * underlying defect survived unnoticed.
 *
 * Neither half of that holds here. This screen shows no data, only the fact of the outage, and it
 * **never clears the notice to re-ask** — the words stay on the tablet for as long as the house is
 * unreachable and go away the moment it is not, so nothing is ever hidden by the attempt. And the
 * thing being recovered is the app's ability to render at all: the alternative to asking again is a
 * kitchen tablet nobody touches until morning, which is the defect this whole change exists to
 * remove, merely on a longer fuse. The schedule backs off to a ceiling ({@link nextProbeDelayMs})
 * so a server that is trying to come back is not hammered while it does.
 *
 * ⚠ **Recovery is only ever a re-ask.** Nothing on this path may adopt a member from anywhere but a
 * fresh `200` off the server — no cached copy, no cookie read in the browser, no "we were signed in
 * a moment ago, carry on". Identity is the server's to state, and a recovery path is exactly where
 * that would be convenient to forget.
 */
export const IdentityProvider = ({ children }: IdentityProviderProps) => {
    const [status, setStatus] = useState<IdentityStatus>('checking');
    const [member, setMember] = useState<CurrentMember | undefined>(undefined);
    const [attempt, setAttempt] = useState(0);
    const unansweredRef = useRef(0);

    useEffect(() => {
        let cancelled = false;
        let timer = 0;

        void fetchCurrentMember().then((outcome) => {
            if (cancelled) return;

            if (outcome.kind === 'unknown') {
                unansweredRef.current += 1;
                setStatus('unknown');
                timer = window.setTimeout(
                    () => setAttempt((previous) => previous + 1),
                    nextProbeDelayMs(unansweredRef.current),
                );
                return;
            }

            unansweredRef.current = 0;
            setMember(outcome.kind === 'signed-in' ? outcome.member : undefined);
            setStatus(outcome.kind === 'signed-in' ? 'signed-in' : 'anonymous');
        });

        return () => {
            cancelled = true;
            window.clearTimeout(timer);
        };
    }, [attempt]);

    const refresh = useCallback(() => {
        // Back to the first delay rather than onward to the next: a person asking is not evidence
        // that the house has got further away. The bump re-runs the effect immediately, and its
        // cleanup drops whatever attempt was already scheduled.
        unansweredRef.current = 0;
        setAttempt((previous) => previous + 1);
    }, []);

    const signIn = useCallback(
        async (memberId: Guid, pin: string): Promise<SignInOutcome> => {
            const outcome = await postSignIn(memberId, pin);
            if (outcome.kind === 'signed-in') {
                setMember(outcome.member);
                setStatus('signed-in');
            }
            return outcome;
        },
        [],
    );

    const signOut = useCallback(async (): Promise<void> => {
        // Local state first: the child has said she is done, and the screen must stop being hers
        // immediately rather than after a round trip she cannot see.
        setMember(undefined);
        setStatus('anonymous');
        await postSignOut();
    }, []);

    const value = useMemo<IdentityState>(
        () => ({ status, member, signIn, signOut, refresh }),
        [status, member, signIn, signOut, refresh],
    );

    // Above the context rather than inside a consumer, and that placement is the decision. Every
    // screen below this either needs a member or is the member picker, so there is nothing under
    // here that can draw an honest pixel while the question is open — and the picker is the
    // specific wrong answer this state exists to stop being given.
    if (status === 'unknown') {
        return <IdentityUnreachable onTryAgain={refresh} />;
    }

    return <IdentityContext.Provider value={value}>{children}</IdentityContext.Provider>;
};

/**
 * Reads the signed-in member.
 * @returns The identity state.
 * @throws When called outside an {@link IdentityProvider} — which is a wiring mistake, not a state.
 */
export const useIdentity = (): IdentityState => {
    const context = useContext(IdentityContext);
    if (!context) {
        throw new Error('useIdentity was called outside an <IdentityProvider>.');
    }
    return context;
};

/**
 * Reads the signed-in member on a screen that only mounts when there is one.
 * @returns The member.
 * @throws When nobody is signed in, which the shell guarantees cannot happen.
 * @remarks
 * Exists so every feature screen does not have to narrow `member` from `CurrentMember | undefined`
 * and invent a branch for a case the router already excluded. The throw is the assertion.
 */
export const useSignedInMember = (): CurrentMember => {
    const { member } = useIdentity();
    if (!member) {
        throw new Error(
            'A screen that requires a signed-in member was mounted without one.',
        );
    }
    return member;
};

/** Options for {@link useIdleSignOut}. */
export interface UseIdleSignOutOptions {
    /** Turn the mechanism on. Only the kiosk passes `true`. */
    enabled: boolean;
    /** Idle milliseconds before signing out. Defaults to 90 seconds. */
    afterMs?: number;
}

/**
 * Returns a shared wall tablet to the member picker after a spell of no touches.
 *
 * Ninety seconds, and only on the kiosk. A child who walks off mid-board must not leave her account
 * open for a sibling to claim chores from — but this is deliberately the *second* way out, never the
 * only one. The board carries an explicit "I am done", because a child who finishes early and wants
 * to hand the tablet to her brother should not have to wait for a timer she cannot see.
 *
 * @param options Whether it is on, and how long the wait is.
 */
export const useIdleSignOut = ({
    enabled,
    afterMs = 90_000,
}: UseIdleSignOutOptions): void => {
    const { signOut } = useIdentity();
    const signOutRef = useRef(signOut);
    signOutRef.current = signOut;

    useEffect(() => {
        if (!enabled) return;

        let timer = 0;

        const restart = () => {
            window.clearTimeout(timer);
            timer = window.setTimeout(() => void signOutRef.current(), afterMs);
        };

        window.addEventListener('pointerdown', restart, { passive: true });
        window.addEventListener('keydown', restart, { passive: true });
        window.addEventListener('touchstart', restart, { passive: true });
        restart();

        return () => {
            window.clearTimeout(timer);
            window.removeEventListener('pointerdown', restart);
            window.removeEventListener('keydown', restart);
            window.removeEventListener('touchstart', restart);
        };
    }, [enabled, afterMs]);
};
