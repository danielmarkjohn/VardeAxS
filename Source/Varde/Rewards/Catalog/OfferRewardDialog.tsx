import { DialogResult, useDialogContext } from '@cratis/arc.react/dialogs';
import { CommandDialog } from '@cratis/components/CommandDialog';
import { Guid } from '@cratis/fundamentals';
import { useState } from 'react';

import {
    HomeNumberField,
    HomeSelectField,
    HomeTextField,
    Icon,
    cn,
    fieldLabel,
    helperText,
} from 'Components';
import strings from 'Strings';

import { RewardKind } from '../RewardKind';
import { Offer } from './Offer/Offer';
import { isPriced, rewardKindKey, unsetMemberId } from './rewardsPageState';

/** The level cap, mirroring `Levelling.MaxLevel`. Bounds the stepper, nothing more. */
const maximumLevel = 50;

/** One member a reward can be reserved for. */
export interface RecipientOption {
    /** The member id, as a string. */
    readonly id: string;
    /** What the member is shown as. */
    readonly name: string;
}

/** Props for {@link OfferRewardDialog}. */
export interface OfferRewardDialogProps {
    /** Who the reward can be reserved for. "Anyone" is prepended by the dialog. */
    members: readonly RecipientOption[];
}

/**
 * The reward offering form.
 *
 * The one thing this form has to get right is that **Penger is unpriced**. A cash claim asks for
 * whatever the member is owed rather than spending a fixed amount of it, so `Offer.Handle` zeroes
 * the price and `OfferValidator` rejects a non-zero one. Choosing Penger therefore replaces the
 * price field with a locked panel rather than leaving an input a parent can fill in and have thrown
 * away — the model has one balance, and a price on a cash-out would read as a second.
 */
export const OfferRewardDialog = ({ members }: OfferRewardDialogProps) => {
    const { closeDialog } = useDialogContext();
    const f = strings.parent.rewards.form;

    // Mirrored into React state so the price field can react to it. `onFieldChange` is the
    // documented way to be told the command moved.
    const [kind, setKind] = useState<RewardKind>(RewardKind.experience);

    const kindOptions = [
        { value: RewardKind.experience, label: strings.rewards.kind.experience.name },
        { value: RewardKind.savingsGoal, label: strings.rewards.kind.savingsGoal.name },
        { value: RewardKind.cash, label: strings.rewards.kind.cash.name },
    ];

    const recipientOptions = [
        { value: unsetMemberId, label: strings.parent.shared.anyone },
        ...members.map((member) => ({ value: member.id, label: member.name })),
    ];

    return (
        <CommandDialog<Offer>
            command={Offer}
            visible
            title={f.title}
            okLabel={strings.common.save}
            cancelLabel={strings.parent.shared.cancel}
            initialValues={{
                kind: RewardKind.experience,
                price: 0,
                unlocksAt: 1,
                availableTo: Guid.parse(unsetMemberId),
            }}
            onFieldChange={(command, fieldName, _oldValue, newValue) => {
                if (fieldName !== 'kind') return;
                const chosen = Number(newValue) as RewardKind;
                setKind(chosen);
                if (!isPriced(chosen)) command.price = 0;
            }}
            onBeforeExecute={(command) => {
                // The select binds a plain string; the command wants a Guid.
                command.availableTo = Guid.parse(
                    String(command.availableTo ?? unsetMemberId),
                );
                if (!isPriced(command.kind)) command.price = 0;
                return command;
            }}
            onSuccess={() => closeDialog(DialogResult.Ok)}
            onCancel={() => closeDialog(DialogResult.Cancelled)}
        >
            <div className='flex flex-col gap-5 py-1'>
                <div className='flex flex-col gap-1'>
                    <HomeTextField<Offer>
                        value={(command) => command.title}
                        title={f.titleField.label}
                        placeholder={f.titleField.placeholder}
                        maxLength={60}
                        required
                    />
                    <p className={helperText}>{f.titleField.help}</p>
                </div>

                <div className='flex flex-col gap-1'>
                    <HomeSelectField<Offer>
                        value={(command) => command.kind}
                        title={f.kindField.label}
                        options={kindOptions}
                        required
                    />
                    <p className={helperText}>{f.kindField.help}</p>
                    <p className={helperText}>
                        {strings.rewards.kind[rewardKindKey(kind)].gloss}
                    </p>
                </div>

                <div className='grid gap-5 sm:grid-cols-2'>
                    {isPriced(kind) ? (
                        <div className='flex flex-col gap-1'>
                            <HomeNumberField<Offer>
                                value={(command) => command.price}
                                title={f.priceField.label}
                                suffix={` ${strings.common.kroner}`}
                                min={0}
                                required
                            />
                            <p className={helperText}>{f.priceField.help}</p>
                        </div>
                    ) : (
                        <div className='flex flex-col gap-2'>
                            <span className={fieldLabel}>{f.priceField.label}</span>
                            <div
                                className={cn(
                                    'flex min-h-tap items-center gap-3 rounded-home-md border-2 border-dashed px-4',
                                    'border-home-locked-border bg-home-locked-soft text-home-locked-ink',
                                )}
                            >
                                <Icon name='lock' size={20} />
                                <span className='font-bold'>
                                    {strings.parent.rewards.unpriced}
                                </span>
                            </div>
                            <p className={helperText}>{f.priceField.cashHelp}</p>
                        </div>
                    )}

                    <div className='flex flex-col gap-1'>
                        <HomeNumberField<Offer>
                            value={(command) => command.unlocksAt}
                            title={f.unlocksAtField.label}
                            min={1}
                            max={maximumLevel}
                            required
                        />
                        <p className={helperText}>{f.unlocksAtField.help}</p>
                    </div>
                </div>

                <HomeSelectField<Offer>
                    value={(command) => command.availableTo}
                    title={f.availableToField.label}
                    placeholder={f.availableToField.placeholder}
                    options={recipientOptions}
                />
            </div>
        </CommandDialog>
    );
};
