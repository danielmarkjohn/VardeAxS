import { Card, cn, CoinAmount, EmptyState, Icon, NoAnswerNotice } from 'Components';
import strings from 'Strings';

import type { DoneRow } from './doneState';

/** Props for {@link DoneList}. */
export interface DoneListProps {
    /** What she has done, most recent first, exactly as the server ordered it. */
    rows: readonly DoneRow[];
    /** Whether the query has answered. False means "not yet", never "nothing". */
    hasAnswered: boolean;
    /** Whether this is the wall tablet, which sizes the rows for the room. */
    kiosk: boolean;
    /** Whether the household has stopped answering this panel's query. */
    unreachable?: boolean;
    /** Tries the recent-work query again. */
    onTryAgain?: () => void;
}

/**
 * The last few things a member has done, most recent first.
 *
 * ── Why this is a list and not a week ────────────────────────────────────────────────────────────
 *
 * It replaces a seven-day strip, and the argument is about containers rather than about numbers.
 * **A grid is a fixed frame with variable fill.** Its seven cells are reserved before the data
 * arrives, so a week in which little happened is *drawn* as emptiness — and three filled boxes out of
 * seven is a completion rate whatever the caption calls it, which is the one thing a child's screen
 * may never show. **A list is growing content in a fixed frame.** It has no empty slots to leave
 * unfilled, so a quiet week is not a hole in this section; it is the twelfth row being a few days
 * older than it would otherwise have been, which nothing on screen can tell you.
 *
 * So: **every row is something that happened. There is no row for a day on which nothing did.**
 *
 * Four things must never be added here, and each will be proposed in good faith:
 *
 *   • **A count.** Not "12 things", not a total of experience, not "and 8 more". The cap exists so
 *     the list cannot grow into a wall, not so that it can be counted — and a running total of
 *     completions is the one number here that would be monotonic and *still* wrong, because it
 *     invites division by the days she has been a member. The section this replaced ended with the
 *     day's experience summed under it; that line went with the day.
 *   • **A day, a date or a relative label on a row.** `DoneEntry` carries none, deliberately, so this
 *     cannot be done without a backend change — see `Done.cs`, and note in particular that twelve
 *     dated rows *are* a streak, handed back to a member who may have switched the streak off.
 *   • **Day headings inside the list.** They reintroduce the cells one level up, and a day with
 *     nothing in it becomes conspicuous by the heading that is not there.
 *   • **A "see everything" link.** An export is a real and good idea; it is a different surface with
 *     a different reader, and it must not arrive as a link at the bottom of a list whose whole design
 *     is that its frame does not move.
 */
export const DoneList = ({
    rows,
    hasAnswered,
    kiosk,
    unreachable = false,
    onTryAgain,
}: DoneListProps) => (
    <section className='flex flex-col gap-3'>
        <h2
            className={cn(
                'font-bold text-home-text-primary',
                kiosk ? 'text-home-title-m' : 'text-home-title-s',
            )}
        >
            {strings.progression.profile.done}
        </h2>

        {/*
         * Three states, and the first two are deliberately different. A query that has not answered
         * draws a wait; a query that answered with nothing draws the sentence for somebody who has
         * genuinely not started. Collapsing them would tell a member with a full history that she has
         * done nothing, for as long as the network takes — which is the failure mode that has already
         * shipped here four times on other screens. `hasAnswered` is the probe, and it is specced.
         */}
        {unreachable && (
            <NoAnswerNotice
                message={strings.common.noAnswer.child.line}
                onTryAgain={onTryAgain}
                size={kiosk ? 'kiosk' : 'child'}
                stale={hasAnswered}
            />
        )}

        {!hasAnswered ? (
            !unreachable && (
                <EmptyState icon='clock' title={strings.app.loading} headingLevel='p' />
            )
        ) : rows.length === 0 ? (
            <EmptyState
                icon='circle'
                title={strings.progression.profile.nothingYet}
                description={strings.progression.profile.nothingYetHint}
                headingLevel='p'
            />
        ) : (
            rows.map((row) => <DoneRowCard key={row.key} row={row} kiosk={kiosk} />)
        )}
    </section>
);

/**
 * One thing she finished, with what it was worth.
 *
 * The title steps up on the wall tablet. Everything else on this screen is sized for the room and
 * this row was not, which left the one line naming actual work she did as the smallest thing on it.
 *
 * ⚠ **The title is never truncated, and the badges drop below it when there is not room.** This row
 * carried `min-w-0 flex-1 truncate`, which hands the text every pixel of shrink while the two badges
 * beside it keep their intrinsic width — so the numbers survive at full size and the name of the work
 * does not. Measured at 390 px: «Tømme oppvaskmaskinen» got **86 px for 240 px of text** and
 * «Støvsuge stua» 86 for 132, while «Rydde rommet» — the same row without a coin — had 193 px and was
 * fine. The rows that clipped were exactly the ones that had earned money.
 *
 * Merely letting it wrap is not the fix: 86 px still only buys four stacked lines. The two badges
 * take 220 of the 306 px available, so at narrow widths they belong on a line of their own.
 *
 * ⚠ **The condition is `sm:` — a width — and not the `kiosk` flag beside it.** The argument here is
 * about how much room the row has, not about which device it is; two screens shipped this defect by
 * naming the surface they happened to measure on. `kiosk` still decides the type *scale*, because
 * that genuinely is about the room the tablet stands in.
 */
const DoneRowCard = ({ row, kiosk }: { row: DoneRow; kiosk: boolean }) => (
    <Card
        padding='sm'
        elevated={false}
        className='flex items-start gap-3 sm:items-center'
    >
        <Icon
            name='check-circle'
            size={kiosk ? 36 : 28}
            strokeWidth={2.4}
            className='mt-0.5 shrink-0 text-home-done-fill sm:mt-0'
        />
        <div className='flex min-w-0 flex-1 flex-col items-start gap-2 sm:flex-row sm:items-center sm:gap-3'>
            <span
                className={cn(
                    'min-w-0 font-semibold break-words text-home-text-primary sm:flex-1',
                    kiosk ? 'text-home-title-s' : 'text-home-body-l',
                )}
            >
                {row.title}
            </span>

            <div className='flex shrink-0 items-center gap-3'>
                <span
                    className={cn(
                        'home-tnum inline-flex items-center gap-1.5 rounded-home-pill px-3 py-1 font-bold',
                        'bg-home-xp-track text-home-xp-ink',
                        kiosk ? 'text-home-body' : 'text-home-body-s',
                    )}
                >
                    +{row.experience} {strings.chores.card.experienceSuffix}
                </span>
                {/* A plikt shows nothing here — the absence of money IS the statement. */}
                {row.reward !== undefined && (
                    <CoinAmount
                        amount={row.reward}
                        tone='coin'
                        size={kiosk ? 'md' : 'sm'}
                        signed
                    />
                )}
            </div>
        </div>
    </Card>
);
