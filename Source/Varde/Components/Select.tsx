import { Dropdown } from '@cratis/components/Dropdown';

import { cn } from './cn';
import { transitionFast } from './styles';

/** One option in a {@link Select}. */
export interface SelectOption<TValue extends string | number> {
    /** The value bound to the command property. */
    value: TValue;
    /** What the option reads as. */
    label: string;
    /** Disable this option only. */
    disabled?: boolean;
}

/** Size steps for {@link Select}. */
export type SelectSize = 'md' | 'lg';

/** Props for {@link Select}. */
export interface SelectProps<TValue extends string | number> {
    /** Currently selected value. */
    value: TValue | null | undefined;
    /** The options to choose from. */
    options: SelectOption<TValue>[];
    /** Called with the chosen value. */
    onChange: (value: TValue) => void;
    /** Called when the control loses focus. */
    onBlur?: () => void;
    /** Shown when nothing is selected. */
    placeholder?: string;
    /** Size step. Defaults to `'md'`. */
    size?: SelectSize;
    /** Show a search box above the option list — use above ~10 options. */
    filter?: boolean;
    /** Allow clearing back to nothing. */
    clearable?: boolean;
    /** Error state. */
    invalid?: boolean;
    /** Disable the control. */
    disabled?: boolean;
    /** Accessible name. Required when no visible `<label>` binds to `id`. */
    ariaLabel?: string;
    /** Id, so an external `<label htmlFor>` can bind to the control. */
    id?: string;
    className?: string;
}

const sizeClasses: Record<SelectSize, string> = {
    md: 'min-h-tap text-home-body',
    lg: 'min-h-tap-child text-home-body-l',
};

/**
 * A single-choice dropdown.
 *
 * Wraps the Cratis `Dropdown` (PrimeReact `Dropdown` underneath). The option
 * PANEL is styled globally in `homePtPreset` — this wrapper owns only the closed
 * trigger. Splitting it that way is deliberate: PrimeReact concatenates
 * global-pt + instance-pt + `className` and tailwind-merge cannot deduplicate
 * across those three, so any slot styled in both places renders twice.
 */
export const Select = <TValue extends string | number>({
    value,
    options,
    onChange,
    onBlur,
    placeholder,
    size = 'md',
    filter = false,
    clearable = false,
    invalid = false,
    disabled = false,
    ariaLabel,
    id,
    className,
}: SelectProps<TValue>) => (
    <Dropdown
        inputId={id}
        value={value ?? undefined}
        options={options}
        optionLabel='label'
        optionValue='value'
        optionDisabled='disabled'
        onChange={event => onChange(event.value as TValue)}
        onBlur={onBlur}
        placeholder={placeholder}
        disabled={disabled}
        filter={filter}
        showClear={clearable}
        ariaLabel={ariaLabel ?? placeholder}
        className={cn(
            'w-full rounded-home-md border-2 bg-home-surface shadow-home-xs',
            transitionFast,
            'focus-within:shadow-[var(--home-ring-focus)]',
            invalid
                ? 'border-home-overdue-fill'
                : 'border-home-border-default focus-within:border-home-border-focus',
            disabled && 'opacity-60',
            sizeClasses[size],
            className
        )}
        pt={{
            input: {
                className: cn(
                    'flex flex-1 items-center truncate px-4 text-home-text-primary',
                    sizeClasses[size]
                ),
                'aria-label': ariaLabel ?? placeholder,
                'aria-invalid': invalid || undefined,
            },
            trigger: { className: 'flex w-tap shrink-0 items-center justify-center text-home-text-tertiary' },
            select: { 'aria-label': ariaLabel ?? placeholder },
        }}
    />
);
