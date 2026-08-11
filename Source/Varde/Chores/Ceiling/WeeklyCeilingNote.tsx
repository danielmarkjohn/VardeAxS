import { AsPublished } from './Ceiling';
import { WeeklyCeilingView } from './WeeklyCeilingView';
import { readCeiling } from './weeklyCeilingState';

/**
 * What the published board can pay in a week, ready to drop onto a parent screen.
 *
 * The container half of the slice's surface: it owns the query and nothing else, and hands the
 * answer to {@link WeeklyCeilingView} through `readCeiling`, where every decision about what the
 * figure means is specified without a DOM.
 *
 * **Self-contained on purpose.** It takes no props and reads its own query, so a screen adds it with
 * one import and one line — which is what keeps the note from growing a copy of itself on the next
 * screen that wants it.
 *
 * ⚠ That is safe here and stops being safe the moment two of these are on one page at once. Two
 * components calling one generated query class leaves one of them holding the default value, which
 * for this one is `{}` and renders as nothing at all. The catalogue mounts exactly one; if a second
 * surface ever wants the figure on the same page, the query moves up to whatever contains both and
 * the value comes down as a prop.
 */
export const WeeklyCeilingNote = () => {
    const [ceiling] = AsPublished.use();
    const note = readCeiling({
        ceiling: ceiling.data,
        isPerforming: ceiling.isPerforming,
        isSuccess: ceiling.isSuccess,
    });

    return <>{!note.isWaiting && <WeeklyCeilingView note={note} />}</>;
};
