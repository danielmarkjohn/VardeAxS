import type { SurfaceMode } from 'DesignSystem';
import strings from 'Strings';

import { Button } from './Button';
import { EmptyState } from './EmptyState';

/** Props for {@link NoAnswerScreen}. */
export interface NoAnswerScreenProps {
    /**
     * Which surface this is being drawn on. Only the control size differs.
     *
     * A wall tablet gets `kiosk` targets because the person is standing at arm's length; everything
     * else gets `child`, which is the floor for any control a seven-year-old uses.
     */
    surface?: SurfaceMode;
    /** Asks the screen to try the house again. */
    onTryAgain: () => void;
}

/**
 * What a screen says when it has nothing to draw and its query stopped answering.
 *
 * The whole-page sibling of {@link NoAnswerNotice}, and the split between them is about what is
 * already on screen rather than about severity. The notice sits *beside* data the household still
 * has and must not replace it; this stands where a page would otherwise show a spinner it will never
 * come back from, so it may take the whole screen — there is nothing to throw away.
 *
 * ── Why this is a component and not five copies of an `EmptyState` ───────────────────────────────
 *
 * `Chores/Board/BoardPage` wrote the first one inline, correctly, and then four more screens with the
 * identical whole-page stall needed the identical block. Five hand-copied error screens drift: one
 * loses its `headingLevel='h1'` and a screen-reader member lands on a page with nothing to land on,
 * one keeps a `child`-sized button on the wall tablet, one gets re-worded. The design system exists
 * to stop exactly that, per `react.md` — *"if a screen needs something the system does not have, add
 * it to `Components/`"*.
 *
 * ── The register is the child's, always ──────────────────────────────────────────────────────────
 *
 * `common.noAnswer.child`, never `common.noAnswer.line`. The shared sentence names a *server*, which
 * is a word a seven-year-old does not have and cannot be given at the moment she needs the sentence.
 * Every screen this component is on is one she can reach — `/`, `/progress`, `/rewards` and all of
 * `/house/*` — so there is no case here for the adult phrasing.
 *
 * ⚠ **The recovery is a person tapping, deliberately, and never a retry loop.** A page that
 * re-queries on a timer looks identical whether it is working or not, which is how the underlying
 * defect survived unnoticed in the first place. One control, in one place, that either fills the
 * screen or does not.
 */
export const NoAnswerScreen = ({ surface, onTryAgain }: NoAnswerScreenProps) => (
    <EmptyState
        icon='wifi-off'
        title={strings.common.noAnswer.child.line}
        description={strings.common.noAnswer.child.hint}
        size='lg'
        headingLevel='h1'
        action={
            <Button
                variant='primary'
                size={surface === 'kiosk' ? 'kiosk' : 'child'}
                iconLeft='repeat'
                onClick={onTryAgain}
            >
                {strings.common.tryAgain}
            </Button>
        }
    />
);
