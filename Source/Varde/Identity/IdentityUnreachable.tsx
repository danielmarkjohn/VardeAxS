import { NoAnswerScreen, PageShell } from 'Components';
import { useSurfaceMode } from 'DesignSystem';

/** Props for {@link IdentityUnreachable}. */
export interface IdentityUnreachableProps {
    /** Asks the house again, now, rather than waiting for the next scheduled attempt. */
    onTryAgain: () => void;
}

/**
 * What the app draws when it cannot find out who is looking at it.
 *
 * ── Why this screen exists at all ────────────────────────────────────────────────────────────────
 *
 * There are only two other things it could draw, and both are lies. The member picker says *nobody
 * is signed in*, which is a statement about the household that nobody has checked — and in the
 * window this screen appears in, the members query is down beside it, so the picker reads «Ingen bor
 * her ennå». That sentence is this project's documented signature for having connected to a
 * different project's database, so drawing it here hands a parent, and the next person to debug it,
 * a diagnosis that is false. The «Sjekker …» wait says an answer is still coming, which is exactly
 * the permanent spinner this codebase keeps having to remove.
 *
 * So the third screen says the true thing: the house cannot be reached. It is the same sentence, in
 * the same words, that every other surface says for the same condition — {@link NoAnswerScreen}
 * carries the argument for the child's register, and it applies with more force here than anywhere,
 * because this is the screen a household meets *before* it has been able to identify anyone.
 *
 * ── The heading level ────────────────────────────────────────────────────────────────────────────
 *
 * `h1`, which is the default and is right: nothing else is on the page. The shell below this — its
 * skip link, its navigation, its `<main>` — has not mounted, because the app does not yet know
 * whose shell to mount. So this component brings its own `<main>`, or a screen-reader member arrives
 * on a document with no landmark at all.
 */
export const IdentityUnreachable = ({ onTryAgain }: IdentityUnreachableProps) => {
    const { surface } = useSurfaceMode();

    return (
        <main className='flex min-h-0 flex-1 flex-col'>
            <PageShell variant={surface}>
                <NoAnswerScreen surface={surface} onTryAgain={onTryAgain} />
            </PageShell>
        </main>
    );
};
