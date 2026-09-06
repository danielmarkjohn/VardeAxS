/** A query result carrying only the state needed for last-successful retention. */
export interface QueryAnswerLike<TData> {
    /** The current payload, including a generated default after failure. */
    readonly data: TData;
    /** Whether the current request has produced a terminal answer. */
    readonly isReady: boolean;
    /** Whether that answer was successful. */
    readonly isSuccess: boolean;
}

/** A successful answer retained under the identity of the query that produced it. */
export interface RetainedQueryAnswer<TData> {
    /** A member id, route scope or stable singleton key. */
    readonly key: string;
    /** The last usable successful payload. */
    readonly data: TData;
}

/**
 * Retains only usable terminal successes for one query identity.
 *
 * @param result The current query state.
 * @param key The identity of the request.
 * @param previous What the screen retained before this result.
 * @param isUsable Distinguishes a real answer from a generated object default.
 * @returns The answer to retain from now on.
 */
export const retainQueryAnswer = <TData>(
    result: QueryAnswerLike<TData>,
    key: string,
    previous: RetainedQueryAnswer<TData> | undefined,
    isUsable: (data: TData) => boolean,
): RetainedQueryAnswer<TData> | undefined =>
    result.isReady && result.isSuccess && isUsable(result.data)
        ? { key, data: result.data }
        : previous;

/**
 * Chooses current usable data or the last success for the same request identity.
 *
 * @param result The current query state.
 * @param key The identity of the request.
 * @param retained The last successful answer.
 * @param isUsable Distinguishes a real answer from a generated object default.
 * @returns Data safe to render, or undefined before the first success.
 */
export const queryDataToShow = <TData>(
    result: QueryAnswerLike<TData>,
    key: string,
    retained: RetainedQueryAnswer<TData> | undefined,
    isUsable: (data: TData) => boolean,
): TData | undefined => {
    if (result.isSuccess && isUsable(result.data)) return result.data;
    return retained?.key === key ? retained.data : undefined;
};
