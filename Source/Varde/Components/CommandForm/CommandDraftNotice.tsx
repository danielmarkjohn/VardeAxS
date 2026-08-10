import { useCommandFormContext } from '@cratis/arc.react/commands';

import { DraftNotice } from '../DraftNotice';

/** Props for {@link CommandDraftNotice}. */
export interface CommandDraftNoticeProps {
    /**
     * What the form should return to.
     *
     * ⚠ Every property the form binds has to be present, including the ones whose blank state is the
     * empty string. `setCommandValues` copies the keys it is given and leaves the rest alone, so a
     * missing key is a field that keeps what the draft put in it — which is worse than not offering
     * the control, because the notice has just claimed the form was reset.
     */
    defaults: Readonly<Record<string, unknown>>;
    /** Called after the fields are reset, so the caller can delete the kept draft and hide this. */
    onStartOver: () => void;
}

/**
 * {@link DraftNotice} for a form built on `CommandForm` or `CommandDialog`.
 *
 * The difference is where "start over" has to reach. A hand-authored sheet holds its draft in its
 * own `useState` and resets it with a setter; a command form holds it on the command instance, which
 * only the form's own context can write to.
 *
 * ⚠ **It resets values on the existing instance and never replaces the instance.** `useCommand`
 * builds one in `useMemo(…, [])` and `CommandForm` applies `initialValues` exactly once, so there is
 * no second chance to hand it a fresh set — remounting the dialog to get one would close and reopen
 * it in the parent's face. `setCommandValues` writes through the same path a field change does and
 * bumps the form's version, which is what re-draws the inputs.
 */
export const CommandDraftNotice = ({ defaults, onStartOver }: CommandDraftNoticeProps) => {
    const { setCommandValues } = useCommandFormContext<Record<string, unknown>>();

    return (
        <DraftNotice
            onStartOver={() => {
                setCommandValues({ ...defaults });
                onStartOver();
            }}
        />
    );
};
