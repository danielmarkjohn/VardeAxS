import { useEffect, useState } from 'react';

import { Button, Field, Select, Sheet } from 'Components';
import strings from 'Strings';

/** One dish, as a picker needs to read it. */
export interface PickableDish {
    /** The dish's id, as the string a command turns back into a `Guid`. */
    readonly id: string;
    /** What the household calls it. */
    readonly name: string;
}

/** Props for {@link DishPickerSheet}. */
export interface DishPickerSheetProps {
    /** Whether the sheet is up. */
    open: boolean;
    /** Called when it is dismissed without a choice. */
    onClose: () => void;
    /** What the sheet is for — planning something, or writing up what was had. */
    title: string;
    /** The day being acted on, written out. */
    subtitle?: string;
    /** The label on the field. */
    fieldLabel: string;
    /** The label on the confirming button. */
    confirmLabel: string;
    /** Everything in the kitchen book, already sorted. */
    dishes: readonly PickableDish[];
    /** The command is in flight. */
    busy: boolean;
    /** What the server said when it refused, in its own words. */
    error?: string;
    /** Called with the chosen dish. */
    onConfirm: (dishId: string) => void;
}

/**
 * Picks one dish out of the kitchen book.
 *
 * The same sheet serves `Plan` and `Make`, because both are the same question asked about a
 * different day — which dish, on this date. The two are still two separate facts on the server, and
 * nothing here ties one to the other.
 *
 * The confirm control is disabled until a dish is chosen. That is an input affordance rather than a
 * validation rule: the server owns whether a plan may land on a day and answers in the household's
 * language, and this only stops the button being offered with nothing to send.
 */
export const DishPickerSheet = ({
    open,
    onClose,
    title,
    subtitle,
    fieldLabel,
    confirmLabel,
    dishes,
    busy,
    error,
    onConfirm,
}: DishPickerSheetProps) => {
    const [chosen, setChosen] = useState<string | undefined>(undefined);

    // A sheet re-opened on a different day must not still be holding the previous day's answer.
    useEffect(() => {
        if (!open) setChosen(undefined);
    }, [open]);

    return (
        <Sheet
            open={open}
            onClose={onClose}
            title={title}
            subtitle={subtitle}
            footer={
                <div className='flex flex-wrap justify-end gap-3'>
                    <Button variant='ghost' size='md' onClick={onClose}>
                        {strings.kitchen.register.cancel}
                    </Button>
                    <Button
                        variant='primary'
                        size='md'
                        loading={busy}
                        disabled={!chosen || busy}
                        onClick={() => chosen && onConfirm(chosen)}
                    >
                        {confirmLabel}
                    </Button>
                </div>
            }
        >
            <div className='flex flex-col gap-4'>
                {error && (
                    <p role='alert' className='text-home-body-s font-medium text-home-overdue-ink'>
                        {error}
                    </p>
                )}

                <Field label={fieldLabel}>
                    {({ id }) => (
                        <Select
                            id={id}
                            value={chosen ?? undefined}
                            options={dishes.map(dish => ({ value: dish.id, label: dish.name }))}
                            onChange={value => setChosen(value)}
                            filter
                            size='lg'
                            placeholder={fieldLabel}
                        />
                    )}
                </Field>
            </div>
        </Sheet>
    );
};
