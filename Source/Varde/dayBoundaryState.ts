/**
 * The browser-local calendar key used only to decide when every screen should ask the server again.
 * The server remains the authority on which household date the answer belongs to.
 *
 * @param date The browser's current local instant.
 * @returns A stable local calendar key.
 */
export const localDayKey = (date: Date): string =>
    [date.getFullYear(), date.getMonth() + 1, date.getDate()]
        .map((part, index) => part.toString().padStart(index === 0 ? 4 : 2, '0'))
        .join('-');

/**
 * Milliseconds until the browser's next local midnight.
 *
 * Constructing tomorrow as a local date rather than adding 24 hours keeps the timer aligned across
 * daylight-saving transitions.
 *
 * @param now The current browser-local instant.
 * @returns A positive delay to the next local day.
 */
export const millisecondsUntilNextDay = (now: Date): number => {
    const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    return Math.max(1, tomorrow.getTime() - now.getTime());
};
