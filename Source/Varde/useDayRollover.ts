import { useEffect, useState } from 'react';

import { localDayKey, millisecondsUntilNextDay } from './dayBoundaryState';

/**
 * Changes once whenever the browser enters a new local calendar day.
 *
 * The value is a React key, not a business date. Remounting the routed screens makes every query ask
 * the server again; only <c>IHouseholdClock</c> decides what date those answers and events use. A
 * visibility check covers a phone whose browser suspended the midnight timer.
 *
 * @returns The current browser-local day key.
 */
export const useDayRollover = (): string => {
    const [day, setDay] = useState(() => localDayKey(new Date()));

    useEffect(() => {
        let timer = 0;

        const schedule = () => {
            window.clearTimeout(timer);
            const now = new Date();
            setDay(localDayKey(now));
            timer = window.setTimeout(schedule, millisecondsUntilNextDay(now) + 50);
        };

        const checkAfterWake = () => {
            if (document.visibilityState === 'visible') schedule();
        };

        schedule();
        document.addEventListener('visibilitychange', checkAfterWake);
        return () => {
            window.clearTimeout(timer);
            document.removeEventListener('visibilitychange', checkAfterWake);
        };
    }, []);

    return day;
};
