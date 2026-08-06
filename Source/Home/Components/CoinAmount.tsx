import strings from 'Strings';

import { cn } from './cn';
import { Icon } from './Icon';

/** Size steps for {@link CoinAmount}. */
export type CoinAmountSize = 'sm' | 'md' | 'lg' | 'xl' | 'kiosk';

/** How the amount is presented. */
export type CoinAmountTone =
    /** Gold pill — an amount that is real money the member has or will get. */
    | 'coin'
    /** Quiet text — a chore's price on a card, a historical figure. */
    | 'plain'
    /** Dimmed — an amount reduced by diminishing returns, or a locked chore. */
    | 'muted'
    /** Outlined gold — queued for payout, not yet handed over. */
    | 'pending';

/** Props for {@link CoinAmount}. */
export interface CoinAmountProps {
    /** Whole kroner. The backend never produces fractions — see `RewardAmount`. */
    amount: number;
    /** Size step. Defaults to `'md'`. */
    size?: CoinAmountSize;
    /** Presentation. Defaults to `'plain'`. */
    tone?: CoinAmountTone;
    /** Draw the coin icon. Defaults to `true` for `'coin'` and `'pending'`. */
    showIcon?: boolean;
    /** Render `+12 kr` rather than `12 kr` — for a gain in a history row. */
    signed?: boolean;
    className?: string;
}

const formatter = new Intl.NumberFormat('nb-NO', { maximumFractionDigits: 0 });

const sizeClasses: Record<CoinAmountSize, string> = {
    sm: 'text-home-body-s gap-1',
    md: 'text-home-body gap-1.5',
    lg: 'text-home-title-s gap-2',
    xl: 'text-home-title-m gap-2.5',
    kiosk: 'text-home-display gap-3',
};

const iconSizes: Record<CoinAmountSize, number> = {
    sm: 16,
    md: 20,
    lg: 26,
    xl: 32,
    kiosk: 48,
};

const toneClasses: Record<CoinAmountTone, string> = {
    coin: 'bg-home-coin-soft text-home-coin-ink rounded-home-pill px-3 py-1',
    plain: 'text-home-text-primary',
    muted: 'text-home-text-tertiary',
    pending:
        'border-2 border-dashed border-home-coin-fill text-home-coin-ink rounded-home-pill px-3 py-1',
};

/**
 * An amount of pocket money.
 *
 * Always tabular-numeric and always in whole kroner, because the two things a
 * child does with this number are compare it with yesterday's and count out the
 * coins to match it. Both break the moment the digits stop lining up or a
 * decimal appears that no coin can pay.
 *
 * `'pending'` exists because HomeApp never pretends money has moved: a reward is
 * earned in the app but *handed over* by a parent, and the dashed outline is the
 * visual difference between "you have this" and "you are owed this".
 */
export const CoinAmount = ({
    amount,
    size = 'md',
    tone = 'plain',
    showIcon,
    signed = false,
    className,
}: CoinAmountProps) => {
    const withIcon = showIcon ?? (tone === 'coin' || tone === 'pending');
    const prefix = signed && amount > 0 ? '+' : '';
    const text = `${prefix}${formatter.format(amount)} ${strings.common.kroner}`;

    return (
        <span
            className={cn(
                'inline-flex items-center font-bold home-tnum whitespace-nowrap leading-none',
                sizeClasses[size],
                toneClasses[tone],
                className
            )}
        >
            {withIcon && <Icon name='coin' size={iconSizes[size]} strokeWidth={2.2} />}
            <span>{text}</span>
        </span>
    );
};
