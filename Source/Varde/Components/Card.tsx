import type { HTMLAttributes, ReactNode } from 'react';

import { cn } from './cn';
import { transitionBase } from './styles';

/** Inner padding preset for {@link Card}. */
export type CardPadding = 'none' | 'sm' | 'md' | 'lg';

/** Surface tone for {@link Card}. */
export type CardTone = 'surface' | 'subtle' | 'primary';

/** Props for {@link Card}. */
export interface CardProps extends HTMLAttributes<HTMLDivElement> {
    /** Inner padding. Defaults to `'md'`. */
    padding?: CardPadding;
    /** Background tone. Defaults to `'surface'`. */
    tone?: CardTone;
    /** Draw the border. Defaults to `true`. */
    bordered?: boolean;
    /** Draw the card shadow. Defaults to `true`. */
    elevated?: boolean;
    /** Lift on hover — use only when the whole card is a click target. */
    interactive?: boolean;
    children?: ReactNode;
}

const paddingClasses: Record<CardPadding, string> = {
    none: '',
    sm: 'p-4',
    md: 'p-5',
    lg: 'p-7',
};

const toneClasses: Record<CardTone, string> = {
    surface: 'bg-home-surface',
    subtle: 'bg-home-subtle',
    primary: 'bg-home-primary-50',
};

/**
 * The base panel surface. Everything that reads as "a thing on the board" —
 * chore cards, profile panels, payout rows — is built on this.
 *
 * The radius is `home-xl` (28 px) rather than something restrained: rounded
 * shapes read as pressable and friendly to a child long before the label does,
 * and it is the single cheapest signal that this is not a spreadsheet.
 */
export const Card = ({
    padding = 'md',
    tone = 'surface',
    bordered = true,
    elevated = true,
    interactive = false,
    children,
    className,
    ...rest
}: CardProps) => (
    <div
        className={cn(
            'rounded-home-xl',
            toneClasses[tone],
            bordered && 'border border-home-border-subtle',
            elevated && 'shadow-home-card',
            interactive && cn(transitionBase, 'hover:shadow-home-lg hover:-translate-y-0.5 cursor-pointer'),
            paddingClasses[padding],
            className
        )}
        {...rest}
    >
        {children}
    </div>
);
