import { Card, EmptyState, SegmentedControl, cn, errorText, helperText } from 'Components';
import strings from 'Strings';

import {
    boardCapChoiceOf,
    boardCapChoicesInOrder,
    stepChoiceOf,
    stepChoicesInOrder,
    withBoardCapChoice,
    withStepChoice,
    type BoardCapChoice,
    type StepChoice,
} from './boardShapingState';
import { hasResolved, type PreferencesLike } from './memberPreferencesState';

/** Props for {@link BoardShapingSection}. */
export interface BoardShapingSectionProps {
    /** The settings in force, or nothing while the query is in flight. */
    readonly preferences: PreferencesLike | undefined;
    /**
     * The settings query stopped answering, so no controls are coming.
     *
     * ⚠ Without this the panel sits on «Et øyeblikk …» for ever during an outage, because Arc never
     * clears `isPerforming` on a transport failure (`queryReachState.ts`) and `hasResolved` is false
     * the whole time. Measured on `/progress` at t+14 s before this prop existed, beside a switches
     * panel that had already recovered its voice.
     */
    readonly isUnreachable: boolean;
    /** A change is in flight, so nothing here responds. */
    readonly isSaving: boolean;
    /**
     * Server messages from a change that came back refused.
     *
     * The same list the switches above are given, because both panels post the same `Set` command
     * and a refusal belongs under whichever control the member just touched. Showing it twice is the
     * cost of that, and it is the right way round: a refusal nobody sees is the worst of the three
     * outcomes a command has.
     */
    readonly problems: readonly string[];
    /**
     * Records the whole record, with one dimension moved.
     *
     * ⚠ The whole record rather than the dimension, because `Set` replaces every field at once. The
     * caller sends what it is handed; {@link withStepChoice} and {@link withBoardCapChoice} are what
     * carry the other eleven back untouched.
     */
    readonly onChange: (wanted: PreferencesLike) => void;
}

/**
 * The member's own answers about how much board she wants to look at.
 *
 * ── Why these two and not the other ten ──────────────────────────────────────────────────────────
 *
 * Both are wired to something that obeys them in the same change that draws them. `Steps` is
 * honoured twice — `Board.cs` stops sending them for `Never`, `boardState.guidanceIsOpen` opens the
 * card for `Always` — and `BoardCap` by `boardState.capBoard`. A switch for a setting nothing reads
 * is a promise the app quietly breaks, and this panel exists because nine of the twelve dimensions
 * were in exactly that state.
 *
 * ⚠ `BoardOrder` is deliberately absent, and its absence is the same rule applied honestly: `Mine`
 * is an order the member arranged for herself and nothing in the model can hold one. Offering it
 * would be the broken promise one layer further in — she would have arranged her board and then
 * watched it ignore her. See `boardShapingState` for what building it would actually take.
 *
 * ── Why it is a row of segments and not a dropdown ───────────────────────────────────────────────
 *
 * `SegmentedControl`'s own documentation makes the argument: a dropdown costs a tap and an overlay
 * to show what this shows for free, and a control that changes shape between visits can never become
 * muscle memory. Both matter more here than usual, because the member most likely to reach for this
 * panel is the one having the hardest day.
 *
 * Every segment is `child`-sized. This is her screen, and the floor on a control a child uses is not
 * negotiable.
 */
export const BoardShapingSection = ({
    preferences,
    isUnreachable,
    isSaving,
    problems,
    onChange,
}: BoardShapingSectionProps) => {
    const copy = strings.chores.boardSettings;

    // Read inside the render so switching language re-reads the tree rather than freezing whichever
    // one the bundle booted in. Exhaustive over both unions, so a choice added later is a compile
    // error here rather than a nameless segment on a settings panel.
    const stepWording = (choice: StepChoice): string => {
        switch (choice) {
            case 'always':
                return copy.steps.always;
            case 'onTap':
                return copy.steps.onTap;
            case 'never':
                return copy.steps.never;
        }
    };

    const capWording = (choice: BoardCapChoice): string => {
        switch (choice) {
            case 'one':
                return copy.cap.one;
            case 'three':
                return copy.cap.three;
            case 'six':
                return copy.cap.six;
            case 'all':
                return copy.cap.all;
        }
    };

    return (
        <section className='flex flex-col gap-3'>
            <h2 className='text-home-title-s font-bold text-home-text-primary'>{copy.heading}</h2>

            <Card padding='md' className='flex flex-col gap-4'>
                <p className={helperText}>{copy.hint}</p>

                {/* The switches panel above carries the *Try again* control for both — one tap
                    re-reads the one query they share, and two identical buttons on one screen is a
                    choice a reader has to make about controls that do the same thing. */}
                {!hasResolved(preferences) && (
                    <EmptyState
                        icon={isUnreachable ? 'wifi-off' : 'clock'}
                        size='sm'
                        title={
                            isUnreachable
                                ? strings.common.noAnswer.child.line
                                : strings.app.loading
                        }
                    />
                )}

                {hasResolved(preferences) && (
                    /*
                     * A native `fieldset`, and it is doing real work rather than grouping: a disabled
                     * fieldset disables every control inside it, which is how a save in flight stops
                     * a second tap without `SegmentedControl` needing a `disabled` prop of its own.
                     * The dimming is the acknowledgement — a control that goes inert and looks
                     * exactly the same reads as an app that has stopped listening.
                     */
                    <fieldset
                        disabled={isSaving}
                        aria-busy={isSaving}
                        className={cn('flex flex-col gap-4', isSaving && 'opacity-60')}
                    >
                        <div className='flex flex-col gap-1'>
                            <SegmentedControl
                                label={copy.steps.label}
                                size='child'
                                value={stepChoiceOf(preferences.steps)}
                                options={stepChoicesInOrder.map(choice => ({
                                    value: choice,
                                    label: stepWording(choice),
                                }))}
                                onChange={choice => onChange(withStepChoice(preferences, choice))}
                            />
                            <p className={helperText}>{copy.steps.description}</p>
                        </div>

                        <div className='flex flex-col gap-1'>
                            <SegmentedControl
                                label={copy.cap.label}
                                size='child'
                                value={boardCapChoiceOf(preferences.boardCap)}
                                options={boardCapChoicesInOrder.map(choice => ({
                                    value: choice,
                                    label: capWording(choice),
                                }))}
                                onChange={choice =>
                                    onChange(withBoardCapChoice(preferences, choice))
                                }
                            />
                            <p className={helperText}>{copy.cap.description}</p>
                        </div>
                    </fieldset>
                )}

                {problems.length > 0 && (
                    <div role='alert' className='flex flex-col gap-1'>
                        {problems.map(problem => (
                            <p key={problem} className={errorText}>
                                {problem}
                            </p>
                        ))}
                    </div>
                )}
            </Card>
        </section>
    );
};
