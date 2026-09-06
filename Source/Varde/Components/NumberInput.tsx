import { InputNumber } from 'primereact/inputnumber';

import { cn } from './cn';

/** Props for {@link NumberInput}. */
export interface NumberInputProps {
    /** Current value. `null` means empty. */
    value: number | null | undefined;
    /** Called with the new value, or `null` when the field is cleared. */
    onChange: (value: number | null) => void;
    /** Called when the control loses focus — used by `CommandForm` for validation. */
    onBlur?: () => void;
    /** Lowest accepted value. */
    min?: number;
    /** Highest accepted value. */
    max?: number;
    /** Step for the +/- buttons. Defaults to `1`. */
    step?: number;
    /** Show the +/- stepper buttons. Defaults to `true` — a parent on a tablet needs them. */
    showButtons?: boolean;
    /** Static suffix rendered inside the field, e.g. `' kr'`. */
    suffix?: string;
    /** Static prefix rendered inside the field. */
    prefix?: string;
    /** Placeholder text. */
    placeholder?: string;
    /** Decimal places. Defaults to `0` — every amount in Varde is a whole number. */
    fractionDigits?: number;
    /** Error state. */
    invalid?: boolean;
    /** Disable the control. */
    disabled?: boolean;
    /** Accessible name. Required when there is no visible `<label>` bound by id. */
    ariaLabel?: string;
    /** Id, so an external `<label htmlFor>` can bind to the control. */
    id?: string;
    className?: string;
}

/**
 * A numeric field.
 *
 * Wraps PrimeReact's `InputNumber` rather than a native `<input type="number">`
 * because we need locale-aware grouping, a suffix rendered inside the field, and
 * stepper buttons big enough to hit — none of which a native number input gives
 * without re-implementing it.
 *
 * All chrome comes from the PrimeReact provider's `inputnumber` slots in
 * `homePtPreset`; this wrapper deliberately adds no border, background or
 * padding of its own. PrimeReact concatenates provider pt, instance pt and
 * `className` without deduplicating between them, so styling the same slot in
 * two places renders a field with two borders and double padding.
 */
export const NumberInput = ({
    value,
    onChange,
    onBlur,
    min,
    max,
    step = 1,
    showButtons = true,
    suffix,
    prefix,
    placeholder,
    fractionDigits = 0,
    invalid = false,
    disabled = false,
    ariaLabel,
    id,
    className,
}: NumberInputProps) => (
    <InputNumber
        inputId={id}
        value={value ?? null}
        onValueChange={(event) => onChange(event.value ?? null)}
        onBlur={onBlur}
        min={min}
        max={max}
        step={step}
        showButtons={showButtons}
        buttonLayout='vertical'
        incrementButtonIcon='pi pi-plus'
        decrementButtonIcon='pi pi-minus'
        suffix={suffix}
        prefix={prefix}
        placeholder={placeholder}
        minFractionDigits={fractionDigits === 0 ? undefined : fractionDigits}
        maxFractionDigits={fractionDigits}
        locale='nb-NO'
        useGrouping={false}
        disabled={disabled}
        aria-label={ariaLabel}
        className={cn('w-full', className)}
        pt={{
            input: {
                root: {
                    'aria-invalid': invalid || undefined,
                    className: invalid ? 'border-home-overdue-fill' : undefined,
                },
            },
        }}
    />
);
