import strings, { format } from 'Strings';

import { Avatar } from './Avatar';
import { cn } from './cn';
import { CoinAmount } from './CoinAmount';
import { Icon, type IconName } from './Icon';
import type { MemberColor } from './memberColors';
import { pressable, transitionBase } from './styles';
import { UnlockMeter } from './UnlockMeter';

/**
 * What a chore is doing right now, from the point of view of the member looking
 * at it.
 *
 * Each tone is carried by THREE redundant signals — icon shape, colour, and the
 * card's fill — so the board stays readable in greyscale, under every form of
 * colour blindness, and for a child who has not yet learned what orange means.
 */
export type ChoreStatus =
    /** Expected today, not done yet. The default. */
    | 'due'
    /** Done today. */
    | 'done'
    /** Was expected on an earlier day and is still not done. */
    | 'overdue'
    /** Someone else's chore, or not expected today. Visible, not actionable. */
    | 'locked';

/** How large the card is drawn. */
export type ChoreCardVariant = 'phone' | 'kiosk';

/** The member a chore belongs to, when the board shows more than one person. */
export interface ChoreAssignee {
    /** Member id — used as the identity-colour seed. */
    id: string;
    /** Display name. */
    name: string;
    /** Avatar key. */
    avatar?: string | null;
    /** Identity colour. */
    color?: MemberColor | string | null;
}

/** Props for {@link ChoreCard}. */
export interface ChoreCardProps {
    /** What the chore is called on the board. */
    title: string;
    /**
     * The level this chore unlocks at — what the meter draws.
     *
     * ⚠ Not a difficulty. A level decides when the chore *appears*, never what it
     * pays; the reward below is whatever the definition says, at every level. See
     * `Planning/Decisions/DECIDED-D1-unlock-ladder-replaces-diminishing-returns.md`.
     */
    unlocksAt: number;
    /**
     * What this chore pays THIS member, in whole kroner.
     *
     * OMIT IT ENTIRELY for a Plikt. A duty carries no money at all, and `0 kr` is not the same
     * statement — it says "this one pays nothing", which invites the comparison with the oppdrag
     * next to it that pays six. The absence says "money is not what this is about", which is the
     * rule the household actually argues from. See UX.md → the plikt/oppdrag distinction.
     */
    reward?: number;
    /** What this chore gives THIS member in experience, already scaled. */
    experience: number;
    /** Current state. Defaults to `'due'`. */
    status?: ChoreStatus;
    /** Size. Defaults to `'phone'`. */
    variant?: ChoreCardVariant;
    /** Whose chore this is. Omit on a single-member board — it is just noise there. */
    assignee?: ChoreAssignee;
    /** Called when the member taps to complete. Omit to render a non-interactive card. */
    onComplete?: () => void;
    /** A completion is in flight. The card stays visible and stops accepting taps. */
    busy?: boolean;
    /** Play the completion celebration. Clear it after `--home-duration-linger`. */
    celebrating?: boolean;
    /** Why the chore is locked — shown instead of the reward row. */
    lockedReason?: string;
    /**
     * The one physical action that starts this chore, without its framing word — `open the door`.
     *
     * Drawn on the card without anything being opened, which is the whole point of it: a person
     * stuck at the start of a job is not going to open a disclosure to find out where to start. It
     * is the only part of a chore's description that lives inside the card, and it is deliberately
     * NOT interactive — the steps, what finished looks like and why the chore exists are a
     * disclosure the board composes UNDER the card, because the whole card is already the button
     * and a nested one is invalid markup that swallows its own taps.
     *
     * ⚠ It is announced as part of the card's accessible name rather than left to be read as
     * content. Inside a `<button>` with an `aria-label`, the label replaces everything within it, so
     * a first move that was only rendered visually would be the one part of the card a blind child
     * could not reach — and it is the part addressed to somebody who cannot get started.
     *
     * Omit it entirely when the chore has none, which is the normal case.
     */
    firstMove?: string;
    className?: string;
}

interface StatusVisuals {
    /** The mark drawn in the status disc. */
    icon: IconName;
    /** Card fill + border. */
    card: string;
    /** Status disc fill + mark colour. */
    disc: string;
    /** Title treatment. */
    title: string;
}

const statusVisuals: Record<ChoreStatus, StatusVisuals> = {
    due: {
        icon: 'circle',
        card: 'bg-home-surface border-home-border-default',
        disc: 'bg-home-due-soft text-home-due-ink border-home-due-border',
        title: 'text-home-text-primary',
    },
    done: {
        icon: 'check',
        card: 'bg-home-done-soft border-home-done-border',
        disc: 'bg-home-done-fill text-home-text-inverse border-home-done-fill',
        title: 'text-home-done-ink line-through decoration-2',
    },
    overdue: {
        icon: 'bell',
        card: 'bg-home-overdue-soft border-home-overdue-border',
        disc: 'bg-home-overdue-fill text-home-text-inverse border-home-overdue-fill',
        title: 'text-home-overdue-ink',
    },
    locked: {
        icon: 'lock',
        card: 'bg-home-locked-soft border-home-locked-border',
        disc: 'bg-home-locked-soft text-home-locked-ink border-home-locked-border',
        title: 'text-home-locked-ink',
    },
};

const layout: Record<ChoreCardVariant, {
    card: string;
    disc: string;
    discIcon: number;
    title: string;
    meter: 'sm' | 'md' | 'lg';
    coin: 'md' | 'lg' | 'xl';
    xp: string;
}> = {
    phone: {
        card: 'min-h-chore-card gap-4 p-4',
        disc: 'size-tap-child',
        discIcon: 32,
        title: 'text-home-title-s',
        meter: 'md',
        coin: 'lg',
        xp: 'text-home-body px-3 py-1',
    },
    kiosk: {
        card: 'min-h-chore-card-kiosk gap-6 p-6',
        disc: 'size-tap-kiosk',
        discIcon: 48,
        title: 'text-home-title-m',
        meter: 'lg',
        coin: 'xl',
        xp: 'text-home-title-s px-4 py-1.5',
    },
};

/**
 * The chore card — the central object of the whole application.
 *
 * Everything about it is arranged around one interaction: a seven-year-old sees
 * a thing she has to do, taps it once, and is told she was rewarded.
 *
 *   • The WHOLE card is the tap target, not a checkbox on it. A 64 px disc
 *     beside a 64 px card that also works is a trap for imprecise aim.
 *   • The status disc is on the LEFT, where a left-to-right reader's eye starts
 *     and where a right-handed child's thumb rests on a phone.
 *   • Reward and experience are shown as *what you get*, side by side and equally
 *     weighted — the money is not the headline, because the money runs out and
 *     the level does not.
 *   • Completion is optimistic in appearance and honest in fact: `busy` keeps
 *     the card on screen and inert while the command round-trips, so a failed
 *     completion never silently vanishes a chore.
 */
export const ChoreCard = ({
    title,
    unlocksAt,
    reward,
    experience,
    status = 'due',
    variant = 'phone',
    assignee,
    onComplete,
    busy = false,
    celebrating = false,
    lockedReason,
    firstMove,
    className,
}: ChoreCardProps) => {
    const visuals = statusVisuals[status];
    const size = layout[variant];
    const actionable = Boolean(onComplete) && status !== 'done' && status !== 'locked';

    /*
     * Shown while there is still something to start, and not once there is not. A cue about where to
     * begin, sitting under a chore that is finished or is not available yet, is an instruction with
     * nothing to instruct — and on a done card it would be the one line that had not been struck
     * through.
     */
    const cue =
        firstMove && status !== 'done' && status !== 'locked'
            ? format(strings.chores.card.firstMove, { move: firstMove })
            : undefined;

    const body = (
        <>
            {/* Status disc */}
            <span
                aria-hidden='true'
                className={cn(
                    'inline-flex items-center justify-center shrink-0 rounded-home-pill border-2',
                    size.disc,
                    visuals.disc,
                    /* `home-celebrate-pop` is a hook, not a style: it carries no animation of its
                       own, and `tokens.css` section 7 uses it to swap the overshoot out for a plain
                       arrival, or to remove the beat entirely, according to the member's own
                       `Celebration` tier. The tier reaches here as an attribute on <html> rather
                       than as a prop, because every board, profile and showcase that draws a card
                       would otherwise have to remember to pass it. */
                    celebrating && 'home-celebrate-pop animate-home-pop'
                )}
            >
                {busy ? (
                    <svg
                        className='animate-spin'
                        width={size.discIcon}
                        height={size.discIcon}
                        viewBox='0 0 24 24'
                        fill='none'
                        stroke='currentColor'
                        strokeWidth='2.5'
                        strokeLinecap='round'
                    >
                        <circle cx='12' cy='12' r='9' strokeOpacity='0.25' />
                        <path d='M12 3a9 9 0 0 1 9 9' />
                    </svg>
                ) : celebrating && status === 'done' ? (
                    /*
                     * The tick draws itself, once, at the moment she taps — the first beat of the
                     * completion sequence in UX.md §6.2. It has to be an inline path rather than
                     * `Icon`, because the animation is a `stroke-dashoffset` sweep and there is
                     * nothing to sweep without a `stroke-dasharray` on the path itself. 32 is a
                     * comfortable over-estimate of this polyline's length: the dash only has to be
                     * at least as long as the stroke for the sweep to start fully hidden.
                     *
                     * Only while `celebrating`. A card that is merely already done — reloaded, or
                     * finished this morning — renders the static mark below, because re-drawing
                     * every tick on every paint would celebrate the page load rather than the work.
                     */
                    <svg
                        width={size.discIcon}
                        height={size.discIcon}
                        viewBox='0 0 24 24'
                        fill='none'
                        stroke='currentColor'
                        strokeWidth='2.6'
                        strokeLinecap='round'
                        strokeLinejoin='round'
                    >
                        {/* The sweep survives every tier but `Still`, where section 7 pins the
                            offset to zero so the tick is simply already there. A member who cannot
                            take the motion must not thereby lose the confirmation that she tapped. */}
                        <path
                            d='M20 6 9 17l-5-5'
                            strokeDasharray='32'
                            className='home-celebrate-draw animate-home-check'
                        />
                    </svg>
                ) : (
                    <Icon name={visuals.icon} size={size.discIcon} strokeWidth={2.6} />
                )}
            </span>

            {/* Title + metadata */}
            <span className='flex min-w-0 flex-1 flex-col items-start gap-2'>
                <span className={cn('font-bold text-left', size.title, visuals.title)}>{title}</span>

                <UnlockMeter
                    unlocksAt={unlocksAt}
                    size={size.meter}
                    dimmed={status === 'done' || status === 'locked'}
                />

                {cue && (
                    <span className='text-left text-home-body-s text-home-text-secondary'>{cue}</span>
                )}

                {status === 'locked' && lockedReason ? (
                    <span className='text-home-body-s text-home-locked-ink'>{lockedReason}</span>
                ) : (
                    <span className='flex flex-wrap items-center gap-3'>
                        <span
                            className={cn(
                                'inline-flex items-center gap-1.5 rounded-home-pill font-bold home-tnum',
                                'bg-home-xp-track text-home-xp-ink',
                                size.xp
                            )}
                        >
                            <Icon name='sparkle' size={variant === 'kiosk' ? 26 : 18} strokeWidth={2.2} />
                            {experience} {strings.chores.card.experienceSuffix}
                        </span>
                        {reward !== undefined && (
                            <CoinAmount
                                amount={reward}
                                size={size.coin}
                                tone={status === 'done' || status === 'locked' ? 'muted' : 'coin'}
                            />
                        )}
                    </span>
                )}
            </span>

            {/* Whose chore it is — only on a shared board */}
            {assignee && (
                <Avatar
                    name={assignee.name}
                    avatar={assignee.avatar}
                    color={assignee.color}
                    seed={assignee.id}
                    size={variant === 'kiosk' ? 'lg' : 'sm'}
                    className='self-start'
                />
            )}

            {/* The floating reward. Purely decorative — the numbers above are the
                record, this is only the moment of being told.

                Which is exactly why `home-celebrate-float` marks it as the first
                thing to go: free-floating text crossing a large kitchen display
                is the most aversive motion class in the app and it carries
                nothing the card and the header do not already show. Section 7
                removes it outright at `Quiet` and below. */}
            {celebrating && (
                <span
                    aria-hidden='true'
                    className='home-celebrate-float pointer-events-none absolute left-1/2 top-1/3 -translate-x-1/2 animate-home-rise text-home-title-m font-bold text-home-xp-ink home-tnum drop-shadow-sm'
                >
                    +{experience} {strings.chores.card.experienceSuffix}
                </span>
            )}
        </>
    );

    const shared = cn(
        'relative flex w-full items-center overflow-hidden rounded-home-xl border-2 text-left',
        'shadow-home-card',
        size.card,
        visuals.card,
        celebrating && 'shadow-home-pop',
        className
    );

    if (!actionable) {
        return (
            <div className={shared} aria-disabled={status === 'locked' || undefined}>
                {body}
            </div>
        );
    }

    return (
        <button
            type='button'
            onClick={onComplete}
            disabled={busy}
            aria-label={
                // A Plikt announces no money either. The spoken name is the only channel a blind
                // child has, so it must not describe a reward the screen deliberately withholds.
                //
                // The first move is appended rather than templated into either sentence, because it
                // is already a complete phrase with its own framing word and it is optional on both
                // branches — four locale keys for one suffix would be four sentences to keep in step.
                [
                    reward === undefined
                        ? format(strings.chores.card.completeActionWithoutReward, { title, experience })
                        : format(strings.chores.card.completeAction, { title, experience, reward }),
                    cue,
                ]
                    .filter(Boolean)
                    .join(' ')
            }
            className={cn(
                shared,
                transitionBase,
                pressable,
                'home-focus-ring hover:shadow-home-lg hover:-translate-y-0.5',
                'disabled:cursor-progress disabled:active:scale-100'
            )}
        >
            {body}
        </button>
    );
};
