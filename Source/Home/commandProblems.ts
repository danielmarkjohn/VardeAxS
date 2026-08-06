/**
 * What to show when a command comes back refused.
 *
 * Validation failures and exceptions are merged into one list because the person reading it does
 * not care which pipe the message came down — they care what to do next. Both kinds arrive from the
 * server already localized: HomeApp's request-localization middleware resolves validator messages
 * under the request's UI culture, which the frontend sets from the language toggle on every call.
 * Rewriting or classifying them here is how a Norwegian field ends up with an English sentence
 * underneath it.
 *
 * There is deliberately no client-side re-implementation of any rule anywhere in the parent
 * screens. The server owns them — `DefineValidator`, `OfferValidator`, `PayOutValidator`,
 * `AddValidator` and the kernel constraints — and a second copy in the browser is a second thing
 * that can disagree.
 *
 * @param validationMessages Messages off the command result's validation results.
 * @param exceptionMessages Messages off the command result's exceptions.
 * @returns Everything worth showing, deduplicated, with the blanks dropped.
 */
export const commandProblems = (
    validationMessages: readonly string[],
    exceptionMessages: readonly string[]
): string[] => [
    ...new Set(
        [...validationMessages, ...exceptionMessages]
            .map(message => message?.trim())
            .filter((message): message is string => Boolean(message))
    ),
];

/**
 * The same list, with a fallback for a refusal that arrived with nothing to say.
 *
 * An unauthorized command answers with a reason on a different field, and a transport failure may
 * answer with none at all. Either way the button has to stop spinning and say something — a control
 * that silently does nothing is the worst of the three outcomes.
 *
 * @param validationMessages Messages off the command result's validation results.
 * @param exceptionMessages Messages off the command result's exceptions.
 * @param fallback What to say when the server said nothing.
 * @returns At least one message.
 */
export const commandProblemsOrFallback = (
    validationMessages: readonly string[],
    exceptionMessages: readonly string[],
    fallback: string
): string[] => {
    const problems = commandProblems(validationMessages, exceptionMessages);
    return problems.length > 0 ? problems : [fallback];
};
