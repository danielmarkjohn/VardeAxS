/*
 * ─────────────────────────────────────────────────────────────────────────────────────────────────
 * The way into the household, from the three screens a child actually stands on.
 * ─────────────────────────────────────────────────────────────────────────────────────────────────
 *
 * ── The defect this closes ───────────────────────────────────────────────────────────────────────
 *
 * `HouseShell` has admitted every signed-in member since decision D13 created it, and for that whole
 * time **no control anywhere in the application navigated a child into it.** `housePathTo` was
 * called in exactly two places, both inside `HouseShell.tsx`, so the shell could be moved around
 * once you were in it and entered from nowhere. The single edge into `/house/*` from outside was the
 * unread-notices row on `/parent/home` — built only when the inbox is not empty, on a screen the
 * parent gate refuses a child outright. With a clear inbox the household shell had no entrance at
 * all.
 *
 * The result is the shape `general.md` names as the one this project keeps producing: not a broken
 * rule, but a rule that works perfectly and has no way in. Nine screens and roughly twenty commands
 * — the calendar, the meal week, the shopping lists, this morning's routine and her own inbox —
 * were open to her on the server and unreachable from her tablet. Every locale file in the
 * repository describes those screens as hers, `Locales/en/calendar.ts` in as many words: they live
 * under `/house/*` *"where a seven-year-old is a full reader"*.
 *
 * ── Why it is here and not on the board ──────────────────────────────────────────────────────────
 *
 * D13 planned one `onOpenHouse` button on `BoardView`, and that plan was never carried out. This is
 * the same door in a place that serves it better, for a reason the board could not: a child's world
 * is three screens — the board, her progress and her prizes — and a button on one of them is a door
 * that exists on a third of the surfaces she stands on. Drawn here, above the content region on all
 * three, the household is one tap away from wherever she happens to be. It also spares the board's
 * density cap, which D13 flagged as the cost it was least comfortable with.
 *
 * ⚠ It is drawn **above** the `#content` region rather than inside it, which is what keeps the skip
 * link honest. `App.tsx` used to note that nothing sat above the content on these three screens, so
 * the link skipped only itself; that is no longer true, and this band is exactly the chrome a
 * keyboard or switch user now wants to pass in one activation.
 *
 * ── Crossing between the shells ──────────────────────────────────────────────────────────────────
 *
 * The destination comes from `houseShellState.houseEntranceFor`, which returns `houseRoot` — one
 * absolute literal, the same way `ParentHomePage` writes out `/house/inbox` rather than importing
 * the other shell's constants. D13 keeps the two shells' routing tables independent and that is a
 * rule about shared code, not a rule that a person cannot walk between them. There is deliberately
 * no shared path helper, no shared nav component and no shared access function anywhere in here.
 */

import { Link } from 'react-router-dom';

import type { Guid } from '@cratis/fundamentals';
import { Icon, cn, pressable } from 'Components';
import { useSurfaceMode, type SurfaceMode } from 'DesignSystem';
import strings, { format } from 'Strings';

import { houseEntranceFor, type HouseDoorway } from './houseShellState';
import { useIdentity } from './Identity/IdentityContext';
import { CountForMember } from './Notifications/Inbox/Inbox';

/**
 * The gutter the band sits in, matched to the page underneath it.
 *
 * `PageShell` owns the real thing and this reproduces its horizontal padding per variant, because
 * the band is a sibling of the page rather than a child of it — a full-bleed row above a guttered
 * column reads as belonging to the browser rather than to the app. Only the top and sides are set:
 * the page below brings its own top padding, which is the gap between the two.
 *
 * ⚠ The kiosk is the surface that cannot afford this. Its board is `overflow-hidden` by design —
 * nobody standing at a fridge discovers content below the fold — so every pixel this band takes is a
 * pixel the board does not get. That is the honest cost of the door and it is why the band is one
 * control tall rather than a pill row.
 */
const bandClasses: Record<SurfaceMode, string> = {
    phone: 'px-4 pt-4',
    kiosk: 'px-kiosk-gutter pt-kiosk-gutter',
    desktop: 'px-8 pt-7',
};

/**
 * How many notices are waiting, on the door itself.
 *
 * ⚠ **This is the only reason the door carries a query at all, and it is the point of putting it
 * here.** Her inbox is one of the nine screens that had no way in, and a door with no indicator on
 * it makes the household somewhere she has to remember to go rather than somewhere that tells her
 * it has something. Decision D15 traded push notifications away on the promise that *"the unread
 * count has to appear on a surface a parent already opens"* — the surfaces a **child** already
 * opens are these three, and until now the promise was kept to nobody but her parents.
 *
 * Its own component so the query's hooks sit below {@link HouseDoor}'s early return: the door draws
 * nothing at all when nobody is signed in, and a hook above that branch changes order between
 * renders.
 *
 * ⚠ **Two consumers of one generated query class on a page leave one of them holding the default.**
 * That is why `AppShell` reads `CountForMember` once and hands the number to both its badge and the
 * parent home. This badge is safe for a different reason and it is worth writing down rather than
 * rediscovering: it renders only on `/`, `/progress` and `/rewards`, and `BoardPage`, `ProfilePage`
 * and `ShowcasePage` do not touch this query. Mounting the door on a fourth screen means checking
 * that again.
 *
 * ⚠ **Primary accent, never a status tone.** `NEURODIVERGENCE.md` §4.7 rules out escalation by name
 * — *"never a badge that escalates, never red, never a count of days"* — and `tokens.css` says why
 * the accent is the right channel: it is interactive chrome, chosen to sit far from every member hue
 * and all four status tones, so *"the app is talking" never reads as "this is Emma's"*. The badge on
 * `HouseShell`'s Inbox pill is drawn the same way, and the duplication is D13's.
 */
const UnreadBadge = ({ memberId }: { memberId: Guid }) => {
    const [unread] = CountForMember.use({ memberId });
    const count = unread.data?.count ?? 0;

    if (count <= 0) return undefined;

    return (
        <span
            aria-label={format(strings.app.house.nav.unread, { count })}
            role='status'
            className={cn(
                'inline-flex min-w-6 items-center justify-center rounded-home-pill px-1.5',
                'bg-home-primary-500 text-home-caption font-bold text-home-primary-on'
            )}
        >
            {count}
        </span>
    );
};

/** Props for {@link HouseDoor}. */
export interface HouseDoorProps {
    /** The doorway to draw, as `houseEntranceFor` decided it. */
    doorway: HouseDoorway;
    /** Whose unread count the badge shows. */
    memberId: Guid;
    /** Which surface this is being drawn on. */
    surface: SurfaceMode;
}

/**
 * The door, once there is somebody to show it to.
 *
 * ⚠ **`min-h-tap-child`, not `min-h-tap`.** Every control a child uses is at least `child` sized,
 * and this is the most child-facing control in the application — it is the one that decides whether
 * two thirds of what the server offers her exists. The shells' own pills are `min-h-tap`, which is
 * the 44 px floor and correct for a row of eight; a single door is not a row and has no density
 * argument to make.
 *
 * A `<Link>` rather than a `Button`, because it navigates: it earns a real `href`, so it is
 * middle-clickable, and a screen reader announces it as the link it is rather than as a button that
 * mysteriously changes the page.
 */
const OpenDoor = ({ doorway, memberId, surface }: HouseDoorProps) => (
    <nav aria-label={strings.app.house.nav.label} className={cn('bg-home-canvas', bandClasses[surface])}>
        <Link
            to={doorway.to}
            className={cn(
                'inline-flex min-h-tap-child items-center gap-3 rounded-home-pill border-2 px-6',
                'border-home-border-default bg-home-surface text-home-body font-semibold',
                'text-home-text-secondary no-underline hover:bg-home-subtle',
                'home-focus-ring',
                pressable
            )}
        >
            <Icon name={doorway.icon} size={24} />
            <span>{strings.app.house.nav.enter}</span>
            <UnreadBadge memberId={memberId} />
        </Link>
    </nav>
);

/**
 * The household's front door, drawn on the surfaces `App.tsx` owns itself.
 *
 * Nothing at all while the identity check is in flight or once it has come back anonymous: the
 * member picker and the waiting screen have no household to open, and flashing a door at somebody
 * who is not signed in is the same flicker `App.tsx`'s three-state check exists to avoid.
 *
 * Who is offered it is not decided here — `houseEntranceFor` decides, it is pure, and it is
 * specified under `for_houseShellState/when_finding_the_way_into_the_household.ts`. This component
 * draws whatever that returns and refuses to have an opinion about roles, which is what stops the
 * question drifting into a place no spec can reach.
 */
export const HouseDoor = () => {
    const { member } = useIdentity();
    const { surface } = useSurfaceMode();

    const doorway = houseEntranceFor(member);

    if (!doorway || !member) return undefined;

    return <OpenDoor doorway={doorway} memberId={member.memberId} surface={surface} />;
};
