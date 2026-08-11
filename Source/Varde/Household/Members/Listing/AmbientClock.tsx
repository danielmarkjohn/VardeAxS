import { useEffect, useState } from 'react';

import { cn } from 'Components';
import { useLocale } from 'Locales/useLocale';
import strings, { format } from 'Strings';

import { msUntilNextMinute, readClock, type ClockScale } from './restingState';

/** Props for {@link AmbientClock}. */
export interface AmbientClockProps {
    /** Type scale for the time. */
    scale: ClockScale;
    /** Draw the date under the time. */
    showsDate: boolean;
}

const timeClasses: Record<ClockScale, string> = {
    hero: 'text-home-hero',
    'display-l': 'text-home-display-l',
};

/**
 * The time, and under it the day, on the screen the kitchen looks at all day.
 *
 * ── Why this is its own component ────────────────────────────────────────────────────────────────
 *
 * Because it is the only thing on the resting screen that changes on its own. The timer lives here
 * rather than in `MemberPicker` so that the minute tick re-renders two lines of text instead of the
 * household's faces, the sign-in state and the keypad — sixty times an hour, for years. Everything
 * it *decides* lives one file over in `restingState.ts`, which is pure and specced; what is left
 * here is the timer, its cleanup and the markup.
 *
 * ── Why the time is a device clock, when four other files forbid one ─────────────────────────────
 *
 * `MealWeekPage`, `TonightPanel`, `UsuallyPage` and `MealPlannerPage` each warn against letting the
 * tablet's own clock decide anything, and they are right: a drifted clock that silently picks which
 * occurrence is "next" is wrong in a way nobody can see. A clock that is *displayed* is the one
 * exception, and it is self-correcting — a household notices a wrong kitchen clock within a day.
 * Nothing here feeds a query, a command or a rule.
 *
 * ── Why it is scheduled and not intervalled ──────────────────────────────────────────────────────
 *
 * The next tick is aimed at the minute boundary, so the digits change when the minute does rather
 * than up to a minute late, and the day re-derives for free on the tick that crosses midnight.
 * There are no seconds: two glyph positions moving 86,400 times a day in the corner of a room
 * people live in is not information, and a blinking colon is a 1 Hz animation nobody started.
 */
export const AmbientClock = ({ scale, showsDate }: AmbientClockProps) => {
    const { locale } = useLocale();
    const [now, setNow] = useState(() => new Date());

    useEffect(() => {
        let timer = 0;

        const scheduleFrom = (moment: Date) => {
            timer = window.setTimeout(() => {
                const current = new Date();
                setNow(current);
                scheduleFrom(current);
            }, msUntilNextMinute(moment));
        };

        // A backgrounded tab has its timers throttled, so a tablet whose browser slept comes back
        // showing the minute it fell asleep on — a photograph of a clock rather than a clock. One
        // read on the way back costs a single render and is the whole fix.
        const resync = () => {
            if (document.visibilityState !== 'visible') return;
            const current = new Date();
            window.clearTimeout(timer);
            setNow(current);
            scheduleFrom(current);
        };

        scheduleFrom(new Date());
        document.addEventListener('visibilitychange', resync);

        return () => {
            window.clearTimeout(timer);
            document.removeEventListener('visibilitychange', resync);
        };
    }, []);

    const reading = readClock(now, locale);

    return (
        <div className='flex flex-col items-center gap-2'>
            {/* One spoken sentence rather than a bare "21:47", which says nothing on its own. The
                date is always in it, even on the layouts too small to draw one: the reason the date
                goes is that nobody two metres away can read it, and that is not a reason to
                withhold it from somebody listening. */}
            <p className='sr-only'>
                {format(strings.identity.picker.clockReading, {
                    time: reading.time,
                    date: reading.date,
                })}
            </p>

            <time
                aria-hidden='true'
                dateTime={`${reading.machineDate}T${reading.time}`}
                className={cn(
                    'home-tnum block font-semibold text-home-text-primary',
                    timeClasses[scale]
                )}
            >
                {reading.time}
            </time>

            {showsDate && (
                <p aria-hidden='true' className='home-tnum text-home-title-l text-home-text-secondary'>
                    {reading.date}
                </p>
            )}
        </div>
    );
};
