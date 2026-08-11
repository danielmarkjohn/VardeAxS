import { useCallback, useMemo, useState } from 'react';

import {
    Avatar,
    cn,
    DeviceSettingsButton,
    EmptyState,
    PageShell,
    PinKeypad,
    pressable,
    transitionBase,
    type AvatarSize,
} from 'Components';
import { useSurfaceMode } from 'DesignSystem';
import strings, { format } from 'Strings';

import { useIdentity } from '../../../Identity/IdentityContext';
import { AmbientClock } from './AmbientClock';
import { AllMembers, type Member } from './Listing';
import { restingLayoutFor } from './restingState';

/**
 * A member tile at each face size: fixed width, radius, padding, and the gap under the picture.
 *
 * **The width is fixed per step**, which is what makes the row arithmetic in `restingState.ts` true
 * rather than hopeful: a long name wraps inside a tile whose width never moves, instead of widening
 * it and pushing the last face onto a row the kiosk cannot scroll to. The two files are one decision
 * written twice — change a width here and the count there.
 *
 * ⚠ **Below `xl` the width is set by the name, not by the picture**, and that is not an oversight.
 * Measured in the browser at nine members: an `md` tile sized to `4.5rem` of avatar plus padding
 * left 70 px for the word under it, and `Mamma` at the 20 px child floor is about 72 — so the names
 * hung over both edges of their tiles and ran into the neighbours. A single word cannot be broken by
 * `break-words`, so no wrapping rule saves it; only a wider tile does. `lg` and `md` are therefore
 * the **same** 7 rem width and differ only in height — which is the point of `md`: it is a third
 * shorter, and that is what buys a second row of faces the room to exist.
 *
 * `picker` reproduces the intrinsic size the tile had before the width was pinned (9 rem of avatar
 * inside 1.25 rem of padding), so the phone, which always draws this step, is unchanged.
 *
 * The radius steps down too. `rounded-home-2xl` is 2.25 rem, which on a small tile is most of its
 * half-height and turns a card into a lozenge.
 */
const tileClasses: Record<AvatarSize, string> = {
    sm: 'w-28 gap-2 rounded-home-lg p-2',
    md: 'w-28 gap-2 rounded-home-xl p-2',
    lg: 'w-28 gap-2 rounded-home-xl p-3',
    xl: 'w-36 gap-3 rounded-home-2xl p-4',
    picker: 'w-[11.5rem] gap-4 rounded-home-2xl p-5',
};

/** The member's name under the picture. Steps down with the face, never below the child floor. */
const nameClasses: Record<AvatarSize, string> = {
    sm: 'text-home-body-s',
    md: 'text-home-body-s',
    lg: 'text-home-body-l',
    xl: 'text-home-title-s',
    picker: 'text-home-title-s',
};

/** Space between tiles. Tightens with the tiles, so the row arithmetic stays whole. */
const facesGap: Record<AvatarSize, string> = {
    sm: 'gap-4',
    md: 'gap-4',
    lg: 'gap-4',
    xl: 'gap-5',
    picker: 'gap-6',
};

/**
 * The sign-in screen, and the resting state of the wall tablet.
 *
 * `AllMembers` is `[AllowAnonymous]` precisely so this can paint before anyone is authenticated —
 * a picker that needed a session to show you who you could sign in as would be a locked door.
 *
 * Three decisions carry the sign-in half of the screen:
 *
 *   • **A member is a tile, not a row.** The whole tile is the target, the picture is 144 px, and
 *     the name sits inside it. A seven-year-old signs in by recognising her own face; the colour
 *     ring is the third redundant signal after the picture and the name, never the first.
 *   • **The keypad appears on the same screen**, with the chosen member pinned above it, so she can
 *     see she picked right before she starts typing — and it appears only for a member whose
 *     `requiresPin` says so. A member without a code is signed in by the tap itself.
 *   • **Order never changes.** A list that re-sorts itself by "most recent" destroys the muscle
 *     memory a child navigates it with, so this sorts by role then name — the same deliberate,
 *     rank-free ordering `Profile.Everyone` uses — and nothing else.
 *
 * ── And three more that only exist because of the other sixteen hours ────────────────────────────
 *
 * This screen is up for roughly ninety seconds a day as a sign-in page and for the rest of the day
 * as a thing in a kitchen. It used to spend that time as a login prompt with good typography: a
 * 60 px question nobody was asking, an instruction too small to read from the room, and three
 * device controls in front of all of it.
 *
 *   • **The clock is the content.** `--text-home-hero` at the kiosk root is 90 px, which is the only
 *     size in the scale a person reads without looking at it, and `tokens.css` minted it for
 *     *"kiosk level number, kiosk clock"* — this is the clock. The question becomes the accessible
 *     heading and stops taking the room's one glanceable slot.
 *   • **Nothing on the screen is time-of-day aware.** `Anchor.cs` and `useTheme.ts` each refuse
 *     clock-driven behaviour in writing, for the same reason both times: the clock is a proxy, and
 *     this app prefers the thing the proxy stands for. One layout, all day, so a household always
 *     knows where an answer will be before it knows what the answer says.
 *   • **The three device controls are behind the gear**, which is the correction `HouseShell` made
 *     for the same reason and this screen never got. `DeviceSettingsButton` opens the same
 *     `DeviceSettingsPanel` the shells use, so there is one copy of those controls again — and it
 *     now renders while the household is still empty, which is the one moment somebody genuinely
 *     needs the language switch and could not reach it.
 */
export const MemberPicker = () => {
    const [members] = AllMembers.use();
    const { signIn } = useIdentity();
    const { surface } = useSurfaceMode();

    const [selected, setSelected] = useState<Member | undefined>(undefined);
    const [pin, setPin] = useState('');
    const [error, setError] = useState<string | undefined>(undefined);
    const [busy, setBusy] = useState(false);
    const [lockedOut, setLockedOut] = useState(false);

    const ordered = useMemo(
        () =>
            [...members.data].sort(
                (left, right) =>
                    left.role - right.role ||
                    // Norwegian collation, so Åse sorts after Anne rather than before Anders.
                    left.name.localeCompare(right.name, 'nb')
            ),
        [members.data]
    );

    const reset = useCallback(() => {
        setSelected(undefined);
        setPin('');
        setError(undefined);
        setLockedOut(false);
    }, []);

    const attempt = useCallback(
        async (member: Member, digits: string) => {
            setBusy(true);
            const outcome = await signIn(member.id, digits);
            setBusy(false);

            // On success the provider flips the shell to the board and this component unmounts;
            // there is nothing left to say here.
            if (outcome.kind === 'signed-in') return outcome;

            setPin('');
            setLockedOut(outcome.kind === 'locked-out');
            return outcome;
        },
        [signIn]
    );

    const choose = useCallback(
        async (member: Member) => {
            setError(undefined);
            setLockedOut(false);
            setPin('');
            // Pin her face at the top first, so the transition to the keypad is one movement rather
            // than a blank pause followed by a screen change.
            setSelected(member);

            // A member with no code signs in by tapping her face. She is seven, she does this
            // several times a day on a tablet in her own kitchen, and a four-digit code between her
            // and her chore board buys nothing the LAN does not already provide — see D12.
            //
            // `requiresPin` is read straight off the member. Until the backend learned about
            // credential-less members, this had to attempt a code-less sign-in and remember the
            // refusal, because there was no way to ask; and that workaround was itself capped at
            // one attempt per page load, because each refusal counted towards the five-strike
            // lockout. Both of those exist only in the history now: the server never counts a
            // code-less sign-in, and the flag says up front whether to draw a keypad.
            if (member.requiresPin) return;

            const outcome = await attempt(member, '');
            if (outcome.kind === 'signed-in') return;

            // Reaching here means the server disagrees with the flag — the projection is behind, or
            // her code was set from another device a moment ago. A wrong-PIN message would accuse
            // her of mistyping one she never typed, so the keypad simply appears; a lockout she has
            // to be told about, or the greyed-out keypad has no explanation.
            setError(outcome.kind === 'locked-out' ? outcome.message : undefined);
        },
        [attempt]
    );

    const submit = useCallback(
        async (digits: string) => {
            if (!selected) return;
            const outcome = await attempt(selected, digits);
            if (outcome.kind !== 'signed-in') setError(outcome.message);
        },
        [attempt, selected]
    );

    const loading = members.isPerforming && !members.hasData;
    const layout = restingLayoutFor(surface, ordered.length);

    // The question is a heading, not the screen. Wherever the clock is drawing, "Hvem er det?"
    // stops being 60 px of the room's most legible real estate and becomes what it always was: the
    // accessible name for a page whose one affordance is a row of faces. During PIN entry it comes
    // back, because at that point somebody is standing at the tablet answering it.
    const headingIsAmbient = !selected && layout.showsClock;

    // `drift` is the burn-in defence, and this is the screen that needs it most. The board is up for
    // ninety seconds at a time; the picker is what the wall tablet shows for the other sixteen hours.
    // It was passed on the board and not here, so the protection was running on the wrong screen.
    return (
        <PageShell variant={surface} drift={surface === 'kiosk'} contentClassName='gap-6 py-6'>
            <h1
                className={cn(
                    'text-center text-home-display font-bold text-home-text-primary',
                    headingIsAmbient && 'sr-only'
                )}
            >
                {strings.identity.picker.title}
            </h1>

            {selected ? (
                <div className='flex flex-col items-center gap-6'>
                    {/* The member stays visible for the whole of PIN entry — she must be able to
                        see she picked right without going back to check. */}
                    <div className='flex items-center gap-4'>
                        <Avatar
                            name={selected.name}
                            avatar={selected.avatar}
                            seed={selected.id.toString()}
                            size='lg'
                            selected
                        />
                        <span className='text-home-title-m font-bold text-home-text-primary'>
                            {selected.name}
                        </span>
                    </div>

                    <PinKeypad
                        value={pin}
                        onChange={setPin}
                        onComplete={digits => void submit(digits)}
                        error={error}
                        busy={busy}
                        disabled={lockedOut}
                        onCancel={reset}
                    />
                </div>
            ) : (
                <>
                    {/* One centred column that floats in whatever height is left, so the
                        composition sits in the middle of the panel rather than piling up under the
                        top gutter. `min-h-0` is load-bearing: the kiosk variant does not scroll and
                        clips in silence, and the thing at the bottom of this column is people. */}
                    <div className='flex min-h-0 flex-1 flex-col items-center justify-center gap-12'>
                        {layout.showsClock && (
                            <AmbientClock scale={layout.clock} showsDate={layout.showsDate} />
                        )}

                        {loading ? (
                            <EmptyState
                                icon='users'
                                title={strings.identity.picker.loading}
                                size='lg'
                            />
                        ) : ordered.length === 0 ? (
                            <EmptyState
                                icon='house'
                                title={strings.identity.picker.empty}
                                size='lg'
                            />
                        ) : (
                            <div
                                className={cn(
                                    'flex flex-wrap items-start justify-center',
                                    facesGap[layout.face]
                                )}
                            >
                                {ordered.map(member => (
                                    <button
                                        key={member.id.toString()}
                                        type='button'
                                        onClick={() => void choose(member)}
                                        disabled={busy}
                                        aria-label={format(strings.identity.picker.chooseMember, {
                                            name: member.name,
                                        })}
                                        className={cn(
                                            'flex min-h-tap-kiosk flex-col items-center',
                                            tileClasses[layout.face],
                                            'border-2 border-home-border-subtle bg-home-surface shadow-home-card',
                                            transitionBase,
                                            pressable,
                                            'home-focus-ring',
                                            'hover:-translate-y-1 hover:shadow-home-lg',
                                            'disabled:opacity-60 disabled:cursor-not-allowed disabled:active:scale-100'
                                        )}
                                    >
                                        <Avatar
                                            name={member.name}
                                            avatar={member.avatar}
                                            seed={member.id.toString()}
                                            size={layout.face}
                                        />
                                        <span
                                            className={cn(
                                                'text-center font-bold break-words text-home-text-primary',
                                                nameClasses[layout.face]
                                            )}
                                        >
                                            {member.name}
                                        </span>
                                    </button>
                                ))}
                            </div>
                        )}

                        {layout.showsHint && !loading && ordered.length > 0 && (
                            <p className='text-center text-home-body-l text-home-text-secondary'>
                                {strings.identity.picker.hint}
                            </p>
                        )}
                    </div>

                    {/* Bottom right, one wordless control, at the adult tap size. It is the only
                        thing on the screen not sized for a child, because it is not for one — and
                        it draws even while the household is empty, which is exactly when somebody
                        needs the language switch and used to have nowhere to find it. */}
                    <div className='flex justify-end'>
                        <DeviceSettingsButton />
                    </div>
                </>
            )}
        </PageShell>
    );
};
