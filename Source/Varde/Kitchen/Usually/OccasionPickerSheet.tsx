import { useState } from 'react';

import { Button, Sheet, TickRow } from 'Components';
import strings from 'Strings';

import type { Occasion } from '../Occasion';
import type { OccasionName } from '../kitchenTags';
import { allOccasionNames, occasionMaskOf } from '../kitchenTags';

/** Props for {@link OccasionPickerSheet}. */
export interface OccasionPickerSheetProps {
    /** Called when it is dismissed without an answer. */
    onClose: () => void;
    /** What the fourth list is asking about now. The sheet opens with these ticked. */
    chosen: readonly OccasionName[];
    /** Called with the mask the household ticked. Never empty — the confirm is off until it is not. */
    onConfirm: (occasions: Occasion) => void;
}

/**
 * Asks which occasion the memory list should answer about.
 *
 * ── Why this is a sheet behind one button, and not a dropdown ────────────────────────────────────
 *
 * The question is seasonal, not daily. A parent opens "what did we do last Christmas" in November,
 * maybe again before påske, and never in August — so whatever this costs, it costs on fifty weeks
 * where nobody is asking. A row of seven toggles left permanently on the screen spends a band of a
 * wall tablet all year to save one tap twice a year, which is the wrong trade on a surface where
 * every other list is trying to be read from across the kitchen.
 *
 * A dropdown is worse than either, and it is what a later editor will reach for. `ForOccasion` takes
 * a **mask**: "jul eller bursdag" is one question and one call, and the union is the whole reason the
 * argument is a `DishOccasions` and not an `Occasion`. A `<Select>` collapses that back to one value
 * and turns the household's ordinary sentence into two searches it has to merge in its head — and it
 * does so silently, because a single-choice control over a multi-bit parameter type-checks fine.
 * If this ever becomes a dropdown, the mask stops earning its existence.
 *
 * So: the list names its own occasion in its heading, one control opens this, and the sheet is where
 * the space is spent. Ticks rather than chips, at `child` size, because everything on `/house/*` is
 * reachable by whoever is standing at the tablet.
 *
 * The draft lives here rather than on the page, and the page mounts this only while it is open — so
 * a sheet dismissed halfway leaves nothing behind, without an effect that has to remember to reset.
 */
export const OccasionPickerSheet = ({ onClose, chosen, onConfirm }: OccasionPickerSheetProps) => {
    const usually = strings.kitchen.usually;
    const [draft, setDraft] = useState<readonly OccasionName[]>(chosen);

    const toggle = (name: OccasionName, ticked: boolean) =>
        setDraft(current =>
            ticked ? [...current, name] : current.filter(chosenName => chosenName !== name)
        );

    return (
        <Sheet
            open
            onClose={onClose}
            title={usually.whichOccasion}
            subtitle={usually.severalOccasions}
            footer={
                <div className='flex flex-wrap justify-end gap-3'>
                    <Button variant='ghost' size='md' onClick={onClose}>
                        {strings.kitchen.register.cancel}
                    </Button>
                    <Button
                        variant='primary'
                        size='md'
                        disabled={draft.length === 0}
                        onClick={() => onConfirm(occasionMaskOf(draft))}
                    >
                        {usually.showOccasion}
                    </Button>
                </div>
            }
        >
            <div className='flex flex-col gap-2'>
                {allOccasionNames.map(name => (
                    <TickRow
                        key={name}
                        size='child'
                        label={strings.kitchen.dish.occasion[name]}
                        ticked={draft.includes(name)}
                        onToggle={ticked => toggle(name, ticked)}
                    />
                ))}
            </div>
        </Sheet>
    );
};
