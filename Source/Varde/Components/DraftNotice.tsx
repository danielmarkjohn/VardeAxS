import strings from 'Strings';

import { Button } from './Button';
import { cn } from './cn';

/** Props for {@link DraftNotice}. */
export interface DraftNoticeProps {
    /** Throws away what was restored and returns the form to its starting state. */
    onStartOver: () => void;
}

/**
 * What a form says when it has opened on something somebody had already started.
 *
 * Rendered only when a draft was actually restored — the caller decides, because a notice that
 * appears on a blank form is a notice people learn to stop reading.
 *
 * ── Why it says anything at all ──────────────────────────────────────────────────────────────────
 *
 * A form that silently comes back full is a form that behaves differently on Tuesday than it did on
 * Monday for reasons the person cannot see, and the only way out of it is to clear seven fields by
 * hand. `NEURODIVERGENCE.md` §1.3 is the argument for restoring the draft; the same section is the
 * argument for saying so and offering the exit, because an unexplained state you have to undo is a
 * demand, and a demand is exactly the cost this whole feature exists to remove.
 *
 * ── Why it is phrased the way it is ──────────────────────────────────────────────────────────────
 *
 * Declarative, per §3.1: it states a fact about the world and stops. Not *"You have an unsaved
 * draft"* — which makes it the person's outstanding obligation — and not a question, which would
 * put a decision in front of somebody who came here to do something else. *"Nothing has been sent"*
 * is the half that matters most: the fear a half-filled form provokes is that it went somewhere.
 */
export const DraftNotice = ({ onStartOver }: DraftNoticeProps) => (
    <div
        className={cn(
            'flex flex-wrap items-center justify-between gap-3 rounded-home-md px-4 py-3',
            'bg-home-subtle border border-home-border-subtle'
        )}
    >
        <p className='text-home-body-s text-home-text-secondary'>{strings.common.draft.restored}</p>
        <Button variant='ghost' size='sm' iconLeft='undo' onClick={onStartOver}>
            {strings.common.draft.startOver}
        </Button>
    </div>
);
