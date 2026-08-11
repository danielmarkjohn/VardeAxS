/*
 * ─────────────────────────────────────────────────────────────────────────────────────────────────
 * One member's settings, for the whole app.
 * ─────────────────────────────────────────────────────────────────────────────────────────────────
 *
 * ── Why this exists at all ───────────────────────────────────────────────────────────────────────
 *
 * `MemberPreferences` carries twelve dimensions and has always been read by the server. What it has
 * never had is a way to reach a pixel in the browser: theme, surface and language are DEVICE-scoped
 * (`DesignSystem/useTheme`, `Locales/useLocale`), which is right for one piece of kitchen furniture
 * and leaves a wall tablet with four people holding no per-person presentation control at all. This
 * is that layer.
 *
 * ── Why a provider and not a hook per screen ─────────────────────────────────────────────────────
 *
 * ⚠ **Two components calling one generated query class on the same page leave one holding the
 * default value**, and which one loses is not ours to choose. `MemberPreferencesCard` already called
 * `ForMember.use` for its own three switches; a second caller anywhere — and the whole point of this
 * layer is that there would be several — would have been that defect with the information missing
 * rather than an indicator. So the query is called ONCE, here, above every consumer, and the answer
 * is passed down. The card now reads this context rather than querying for itself.
 *
 * ── Attributes for three of them, context for the fourth kind ────────────────────────────────────
 *
 * Motion, celebration and palette leave through `<html>` attributes, because the components that
 * have to obey them — `ChoreCard`, `LevelBadge`, `XpBar` — are rendered from slice folders all over
 * the app, and a prop threaded to all of them is a prop somebody forgets on the one screen a child
 * uses most. The reasoning is written out in `tokens.css` section 7.
 *
 * The context still hands back the record itself, because the settings PANEL has to read the other
 * nine to send them back untouched, and because `Set` replaces the whole record rather than applying
 * a delta.
 *
 * ── What the app looks like before the query answers ─────────────────────────────────────────────
 *
 * The preferences are a query, so they land after first paint. Left alone that is a visible flash:
 * a member who has asked for the low-stimulus palette would get one frame of full chroma every time
 * the tablet wakes, which is precisely the population that frame is worst for.
 *
 * So the last answer is cached in `localStorage` under the member's own id and applied in a layout
 * effect — before the browser paints — the moment identity is known. `IdentityProvider` already
 * blocks the whole app on `/me`, so by the time this mounts there is a member id to key on. On the
 * very first sign-in for a member there is nothing cached and the app paints the household defaults
 * until the query answers, which is one flash, once, per member per device. That is the same trade
 * `useTheme` makes for the palette and for the same reason.
 *
 * ⚠ The cache is never a fallback for a *bad* read — see `unpackPresentation`. Anything
 * unrecognised is treated as "not known yet", never as a default, because a guess and an answer are
 * indistinguishable once they are both in a variable.
 */

import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useLayoutEffect,
    useMemo,
    useRef,
    useState,
    type ReactNode,
} from 'react';

import type { Guid } from '@cratis/fundamentals';
import {
    applyCelebrationTier,
    applyLook,
    applyMotionPreference,
    applyPalette,
} from 'DesignSystem';

import { useQueryReach } from '../../../useQueryReach';
import { ForMember } from './Preferences';
import { hasResolved, type PreferencesLike } from './memberPreferencesState';
import {
    packPresentation,
    presentationOf,
    unpackPresentation,
    type MemberPresentation,
} from './memberPresentationState';

/** What {@link useMemberPresentation} hands back. */
export interface MemberPresentationState {
    /** The settings in force, or nothing until the query has answered. */
    readonly preferences?: PreferencesLike;
    /**
     * The query is still out, and still plausibly coming.
     *
     * ⚠ **Bounded, and that is the whole point.** It goes false when the query answers *or* when it
     * has plainly stopped answering — see the note on the provider. Every consumer treating this as
     * "keep waiting" therefore stops waiting eventually, which the raw `isPerforming` never does.
     */
    readonly isLoading: boolean;
    /**
     * The query stopped answering and no settings will arrive.
     *
     * Separate from `isLoading` going false, because the two mean opposite things to a reader: one is
     * an answer, the other is the absence of one. A screen with nothing to draw needs to tell them
     * apart, or it explains the silence with whatever sentence it happened to have — which is how a
     * dropped LAN comes to be described as a save that failed.
     */
    readonly isUnreachable: boolean;
    /** Re-reads the settings. Awaited after a save, so the panel shows the server's answer. */
    readonly refresh: () => Promise<void>;
}

const MemberPresentationContext = createContext<MemberPresentationState | undefined>(undefined);

const STORAGE_PREFIX = 'home-presentation:';

const canUseDom = (): boolean => typeof window !== 'undefined';

const storageKeyFor = (memberId: Guid): string => `${STORAGE_PREFIX}${memberId.toString()}`;

/**
 * The last presentation this device saw for a member, if it saw one.
 *
 * Wrapped because `localStorage` throws rather than returning nothing when a browser is in a mode
 * that forbids it, and a settings cache must never be the reason the app fails to start.
 *
 * @param memberId Whose settings to look for.
 * @returns The cached presentation, or `undefined`.
 */
const readCachedPresentation = (memberId: Guid): MemberPresentation | undefined => {
    if (!canUseDom()) return undefined;
    try {
        return unpackPresentation(window.localStorage.getItem(storageKeyFor(memberId)) ?? undefined);
    } catch {
        return undefined;
    }
};

/**
 * Remembers a presentation so the next paint on this device starts correct.
 *
 * @param memberId Whose settings these are.
 * @param presentation The presentation the server just confirmed.
 */
const writeCachedPresentation = (memberId: Guid, presentation: MemberPresentation): void => {
    if (!canUseDom()) return;
    try {
        window.localStorage.setItem(storageKeyFor(memberId), packPresentation(presentation));
    } catch {
        // A full or forbidden store costs one frame of the standard palette on the next wake, which
        // is not worth failing a screen over.
    }
};

const applyPresentation = (presentation: MemberPresentation | undefined): void => {
    applyMotionPreference(presentation?.reduceMotion ?? false);
    applyCelebrationTier(presentation?.celebration);
    applyPalette(presentation?.lowStimulus ?? false);

    // ⚠ `applyLook` resolves `undefined` to the DEVICE's look rather than to nothing, so this line is
    // also what hands the wall back on sign-out — see its remarks. That is why the look is passed
    // through even when there is no presentation, where the three above pass a flat default.
    applyLook(presentation?.look);
};

/** Props for {@link MemberPresentationProvider}. */
export interface MemberPresentationProviderProps {
    /** Whose settings the app below this should obey. */
    readonly memberId: Guid;
    readonly children: ReactNode;
}

/**
 * Reads one member's settings once and paints the app with them.
 *
 * Mounted in `App.tsx` inside `IdentityProvider`, which is the only place that knows who is looking
 * at the screen and the only place high enough to cover every consumer.
 */
export const MemberPresentationProvider = ({
    memberId,
    children,
}: MemberPresentationProviderProps) => {
    const [preferences, refreshPreferences] = ForMember.use({ memberId });

    const current = preferences.data;
    const answered = hasResolved(current) ? current : undefined;
    const presentation = presentationOf(answered);

    // The cached answer is read once per member rather than on every render: it is a starting point,
    // and re-reading it after the query has spoken would be a second opinion nobody asked for.
    const [cached, setCached] = useState<MemberPresentation | undefined>(() =>
        readCachedPresentation(memberId)
    );
    useEffect(() => setCached(readCachedPresentation(memberId)), [memberId]);

    // ⚠ Once a presentation has been painted it is never un-painted, only replaced. A query in
    // flight, a refetch, a moment where the record is not yet resolved — none of those is a member
    // saying "put the colour back", and treating them as one would strobe the screen of the person
    // least able to take it. `applyPresentation(undefined)` is therefore reachable only before the
    // first answer of the session, when there is nothing on the root to remove anyway.
    const lastPainted = useRef<MemberPresentation | undefined>(undefined);
    const wanted = presentation ?? lastPainted.current ?? cached;
    lastPainted.current = wanted;

    // Layout effect rather than `useEffect`: this writes the attributes the very first paint reads,
    // and an ordinary effect runs after that paint. The difference is exactly the flash this cache
    // exists to remove.
    useLayoutEffect(() => {
        applyPresentation(wanted);
    }, [wanted]);

    /*
     * ⚠ **The look is handed back on sign-out, and nothing else in the app would have done it.**
     * This provider mounts inside `SignedIn`, so unmounting IS signing out. Without this the wall
     * keeps whoever last used it — and because the kiosk idles out after 90 seconds, "last used it"
     * means the tablet wears one member's colours for the sixteen hours a day it is showing the
     * member picker to everybody else. There is no gate anywhere that can see that.
     *
     * An empty dependency array on purpose: the cleanup has to run on unmount and NOT between
     * presentations, which is why it cannot live in the effect above. `applyLook(undefined)` resolves
     * to the device's own look rather than removing the attribute — signing out returns the wall to
     * the household, it does not strip it.
     *
     * ⚠ The other three axes are deliberately not reset here. Motion, celebration and palette are
     * accessibility settings rather than decoration, and leaving a wall tablet mid-reduction is the
     * safe direction to fail; a look is the only one of the four that is purely taste.
     */
    useLayoutEffect(() => () => applyLook(undefined), []);

    useEffect(() => {
        if (presentation === undefined) return;
        writeCachedPresentation(memberId, presentation);
    }, [memberId, presentation]);

    // `PerformQuery` is a fresh closure every render, so the callback below reaches it through a ref
    // rather than closing over it and being rebuilt each time.
    const refreshRef = useRef(refreshPreferences);
    refreshRef.current = refreshPreferences;

    /*
     * ⚠ **The arguments are passed again, and leaving them off is a silent, total failure.**
     * `PerformQuery` hands whatever it is given straight to `queryInstance.perform(args)`, so a bare
     * `refresh()` re-performs a query whose required `memberId` is now undefined. Measured in a
     * browser: the POST returns 200, **no GET is issued at all**, the result falls back to the
     * generated `defaultValue` of `{}`, `hasResolved` goes false, and the whole panel collapses to
     * its "That did not save" empty state and never comes back — after a save that in fact
     * succeeded. Every later tap is then swallowed by the `hasResolved` guard, so the settings
     * screen accepts exactly one change per page load and lies about it.
     *
     * Nothing in the four gates can see this. The command spec passes, the query spec passes, the
     * build passes, and the screen is wrong the moment a person touches it twice.
     */
    /*
     * Which wait the deadline below is measuring, and the reason this provider needs one at all.
     * Every consumer's recovery control comes back through `refresh`, and a refresh tapped while the
     * house is still down re-performs a query that is still out — `isPerforming` never goes false
     * across it, so without a key naming the new wait the clock would still hold the old one and
     * `isUnreachable` would come back true in the frame it was cleared. The counter lives here rather
     * than in each consumer because `refresh` is the one door all of them use.
     */
    const [attempt, setAttempt] = useState(0);

    const refresh = useCallback(async (): Promise<void> => {
        setAttempt(previous => previous + 1);
        await refreshRef.current({ memberId });
    }, [memberId]);

    /*
     * ── Why the raw `isPerforming` cannot be handed on ───────────────────────────────────────────
     *
     * ⚠ **It never goes false when the query fails at the transport.** Arc's `useQuery` swallows the
     * rejection and leaves the result at `QueryResultWithState.initial` — success true, exceptions
     * none, performing true — for ever; `queryReachState.ts` carries the citations. So `isLoading`
     * built straight from it is not "the query is still out", it is "the query is still out, or the
     * house is gone, and this provider will never tell you which".
     *
     * That mattered here more than on any one screen. This provider sits ABOVE the router and paints
     * motion, celebration and palette for the whole app, so whatever it does on failure it does
     * everywhere. `BoardPage`'s escape hatch — *"a query that has stopped performing lets the board
     * through on the defaults"* — was written against exactly this flag and was held shut by it.
     *
     * A deadline is the only instrument available, and `useQueryReach` is it. `isLoading` now means
     * *plausibly still coming*, which is what every consumer already believed it meant.
     *
     * ⚠ **Falling through to defaults is honest here and is not honest everywhere.** Every one of the
     * twelve preferences has a household default, so a member briefly seeing the standard palette is
     * the recoverable wrongness `boardGate` licenses. A query whose default value is `{}` — or `[]`,
     * or a zero — has no such licence: there the absence has to be said out loud, which is what
     * `isUnreachable` is for.
     */
    const reach = useQueryReach(preferences.isPerforming, undefined, `${memberId}:${attempt}`);

    const value = useMemo<MemberPresentationState>(
        () => ({
            preferences: answered,
            isLoading: reach === 'waiting',
            isUnreachable: reach === 'unreachable',
            refresh,
        }),
        [answered, reach, refresh]
    );

    return (
        <MemberPresentationContext.Provider value={value}>
            {children}
        </MemberPresentationContext.Provider>
    );
};

/**
 * Reads the signed-in member's settings.
 *
 * @returns The settings, whether they have arrived, and a way to re-read them.
 * @throws When called outside a {@link MemberPresentationProvider} — a wiring mistake, not a state.
 */
export const useMemberPresentation = (): MemberPresentationState => {
    const context = useContext(MemberPresentationContext);
    if (!context) {
        throw new Error(
            'useMemberPresentation was called outside a <MemberPresentationProvider>.'
        );
    }
    return context;
};
