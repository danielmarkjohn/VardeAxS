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

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

import type { Guid } from '@cratis/fundamentals';

import { fetchCurrentMember, postSignIn, postSignOut, type CurrentMember, type SignInOutcome } from './identityApi';

/** Where the app is in the "who is this" question. */
export type IdentityStatus =
    /** The first `/me` call is still out. Nothing may render yet — see the note on flicker below. */
    | 'checking'
    /** Nobody is signed in. The member picker owns the screen. */
    | 'anonymous'
    /** Somebody is signed in and {@link IdentityState.member} is set. */
    | 'signed-in';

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
 */
export const IdentityProvider = ({ children }: IdentityProviderProps) => {
    const [status, setStatus] = useState<IdentityStatus>('checking');
    const [member, setMember] = useState<CurrentMember | undefined>(undefined);

    useEffect(() => {
        let cancelled = false;

        void fetchCurrentMember().then(current => {
            if (cancelled) return;
            setMember(current);
            setStatus(current ? 'signed-in' : 'anonymous');
        });

        return () => {
            cancelled = true;
        };
    }, []);

    const signIn = useCallback(async (memberId: Guid, pin: string): Promise<SignInOutcome> => {
        const outcome = await postSignIn(memberId, pin);
        if (outcome.kind === 'signed-in') {
            setMember(outcome.member);
            setStatus('signed-in');
        }
        return outcome;
    }, []);

    const signOut = useCallback(async (): Promise<void> => {
        // Local state first: the child has said she is done, and the screen must stop being hers
        // immediately rather than after a round trip she cannot see.
        setMember(undefined);
        setStatus('anonymous');
        await postSignOut();
    }, []);

    const value = useMemo<IdentityState>(
        () => ({ status, member, signIn, signOut }),
        [status, member, signIn, signOut]
    );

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
        throw new Error('A screen that requires a signed-in member was mounted without one.');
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
export const useIdleSignOut = ({ enabled, afterMs = 90_000 }: UseIdleSignOutOptions): void => {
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
