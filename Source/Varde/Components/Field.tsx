import { useId, type ReactNode } from 'react';

import { cn } from './cn';
import { errorText, fieldLabel, helperText } from './styles';

/** Props for {@link Field}. */
export interface FieldProps {
    /** The visible label. */
    label: ReactNode;
    /** Supporting text under the control — units, rules of thumb, examples. */
    description?: ReactNode;
    /** Validation failure. Presence puts the field in the error state. */
    error?: string | null;
    /** Mark the field as required, visually and for assistive tech. */
    required?: boolean;
    /**
     * Render function receiving the ids the control must carry, so the label,
     * the description and the error are properly associated. Using a render prop
     * rather than cloning children keeps this honest for controls that are not
     * a single element (a radio group, the weekday toggle).
     */
    children: (ids: { id: string; describedBy: string | undefined; invalid: boolean }) => ReactNode;
    className?: string;
}

/**
 * Label + control + help + error, wired together.
 *
 * Used for hand-authored forms. Fields inside a Cratis `CommandForm` get their
 * chrome from the form itself and render only the bare control — see the
 * `CommandForm/` wrappers.
 */
export const Field = ({
    label,
    description,
    error,
    required = false,
    children,
    className,
}: FieldProps) => {
    const id = useId();
    const descriptionId = `${id}-description`;
    const errorId = `${id}-error`;
    const describedBy =
        [description ? descriptionId : null, error ? errorId : null].filter(Boolean).join(' ') ||
        undefined;

    return (
        <div className={cn('flex flex-col gap-2', className)}>
            <label htmlFor={id} className={fieldLabel}>
                {label}
                {required && (
                    <span aria-hidden='true' className='ml-1 text-home-overdue-ink'>
                        *
                    </span>
                )}
            </label>

            {children({ id, describedBy, invalid: Boolean(error) })}

            {description && (
                <p id={descriptionId} className={helperText}>
                    {description}
                </p>
            )}
            {error && (
                <p id={errorId} role='alert' className={errorText}>
                    {error}
                </p>
            )}
        </div>
    );
};
