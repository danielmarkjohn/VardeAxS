import { useCallback, useMemo, useState } from 'react';

import {
    Avatar,
    Button,
    cn,
    EmptyState,
    LanguageToggle,
    PageShell,
    PinKeypad,
    pressable,
    transitionBase,
} from 'Components';
import { useSurfaceMode, useTheme } from 'DesignSystem';
import strings, { format } from 'Strings';

import { useIdentity } from '../../../Identity/IdentityContext';
import { AllMembers, type Member } from './Listing';

/**
 * The sign-in screen, and the resting state of the wall tablet.
 *
 * `AllMembers` is `[AllowAnonymous]` precisely so this can paint before anyone is authenticated —
 * a picker that needed a session to show you who you could sign in as would be a locked door.
 *
 * Three decisions carry the whole screen:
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

    // `drift` is the burn-in defence, and this is the screen that needs it most. The board is up for
    // ninety seconds at a time; the picker is what the wall tablet shows for the other sixteen hours.
    // It was passed on the board and not here, so the protection was running on the wrong screen.
    return (
        <PageShell variant={surface} drift={surface === 'kiosk'} contentClassName='gap-8 py-6'>
            <h1 className='text-center text-home-display font-bold text-home-text-primary'>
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
            ) : loading ? (
                <EmptyState icon='users' title={strings.identity.picker.loading} size='lg' />
            ) : ordered.length === 0 ? (
                <EmptyState icon='house' title={strings.identity.picker.empty} size='lg' />
            ) : (
                <>
                    <div className='flex flex-wrap items-start justify-center gap-6'>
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
                                    'flex min-h-tap-kiosk flex-col items-center gap-4 p-5',
                                    'rounded-home-2xl border-2 border-home-border-subtle bg-home-surface shadow-home-card',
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
                                    size='picker'
                                />
                                <span className='text-home-title-s font-bold text-home-text-primary'>
                                    {member.name}
                                </span>
                            </button>
                        ))}
                    </div>

                    <p className='text-center text-home-body-l text-home-text-secondary'>
                        {strings.identity.picker.hint}
                    </p>

                    <DeviceSettings />
                </>
            )}
        </PageShell>
    );
};

/**
 * The device's own settings: which palette, how big, which language.
 *
 * They live on the picker and nowhere else, and that placement is the whole design. Surface mode is
 * a property of the DEVICE, not of the person holding it — a 10" wall tablet and a 10" tablet held
 * in a lap report the same viewport and need very different type sizes, so no media query can tell
 * them apart and the household has to say which one this is, once. The picker is where a device is
 * set up, and it is the one screen no child is trying to get work done on: putting these controls on
 * her board instead would hand a seven-year-old three ways to make the app unreadable.
 */
const DeviceSettings = () => {
    const { theme, toggleTheme } = useTheme();
    const { surface, setSurface } = useSurfaceMode();

    return (
        <div className='flex flex-wrap items-center justify-center gap-3 pt-4'>
            <Button
                variant='ghost'
                size='sm'
                iconLeft={theme === 'dark' ? 'sun' : 'moon'}
                onClick={toggleTheme}
            >
                {theme === 'dark' ? strings.app.theme.light : strings.app.theme.dark}
            </Button>

            <Button
                variant='ghost'
                size='sm'
                iconLeft='house'
                onClick={() => setSurface(surface === 'kiosk' ? 'phone' : 'kiosk')}
            >
                {surface === 'kiosk' ? strings.app.surface.phone : strings.app.surface.kiosk}
            </Button>

            <LanguageToggle hideLabel />
        </div>
    );
};
