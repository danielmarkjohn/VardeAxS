import type { ReactNode } from 'react';

import { cn } from './cn';
import { Icon, type IconName } from './Icon';

/** Vertical density for {@link EmptyState}. */
export type EmptyStateSize = 'sm' | 'md' | 'lg';

/** The mood an empty state is in. */
export type EmptyStateTone = 'neutral' | 'celebrate' | 'locked';

/** What the title is, in the document outline. */
export type EmptyStateHeading = 'h1' | 'h2' | 'h3' | 'p';

/** Props for {@link EmptyState}. */
export interface EmptyStateProps {
    /** The mark at the top. */
    icon?: IconName;
    /** One short line. On a child surface, keep it under six words. */
    title: ReactNode;
    /** Supporting sentence. Optional — often the title is enough. */
    description?: ReactNode;
    /** Call to action, usually a `<Button>`. */
    action?: ReactNode;
    /** Mood. Defaults to `'neutral'`. */
    tone?: EmptyStateTone;
    /** Density. Defaults to `'md'`. */
    size?: EmptyStateSize;
    /**
     * What the title is in the outline. Defaults to `'h2'` — see the note on the component.
     * Pass `'h1'` where the empty state *is* the whole page, and `'p'` where the surrounding
     * markup already names this region and a second heading would only add noise.
     */
    headingLevel?: EmptyStateHeading;
    className?: string;
}

const sizeClasses: Record<EmptyStateSize, string> = {
    sm: 'py-8 gap-3',
    md: 'py-12 gap-4',
    lg: 'py-20 gap-5',
};

const iconSizes: Record<EmptyStateSize, number> = {
    sm: 40,
    md: 56,
    lg: 80,
};

const titleSizes: Record<EmptyStateSize, string> = {
    sm: 'text-home-body-l',
    md: 'text-home-title-s',
    lg: 'text-home-title-m',
};

const toneClasses: Record<EmptyStateTone, string> = {
    neutral: 'text-home-text-tertiary',
    celebrate: 'text-home-done-fill',
    locked: 'text-home-locked-ink',
};

/**
 * The "there is nothing here" surface.
 *
 * `'celebrate'` is the important one and is not decoration: an empty chore board
 * at 17:00 means the child has finished everything, which is the single best
 * outcome the app has. Rendering that as a grey "no items" would throw away the
 * best moment of the day.
 *
 * **The title is a heading, and `'h2'` is the default because that is what is
 * right most often.** This component is used two ways. 40 of the 51 call sites
 * are a panel inside a page that already carries an `h1` through
 * `<PageHeader>`, and there `h2` is both correct and never a skip, whether the
 * section around it is titled or not. The other eleven are the whole page and
 * want `headingLevel='h1'`, because the empty state is the only thing on the
 * screen and a page with no `h1` gives a screen-reader member nothing to land
 * on. Three of those eleven are states a household actually sits in — the two
 * shells' refusals and a list that does not exist — and eight are the moment
 * before a query answers.
 *
 * It was a `<p>` until 2026-08-11, which is how three of those six came to have
 * no `h1` at all. Tying the level to `size` instead was considered and dropped:
 * it happens to sort the current call sites correctly, and it would silently
 * restructure the outline the first time somebody made an inline panel roomier.
 */
export const EmptyState = ({
    icon,
    title,
    description,
    action,
    tone = 'neutral',
    size = 'md',
    headingLevel = 'h2',
    className,
}: EmptyStateProps) => {
    const Title = headingLevel;

    return (
        <div
            className={cn(
                'flex flex-col items-center px-6 text-center',
                sizeClasses[size],
                className
            )}
        >
            {icon && (
                <Icon
                    name={icon}
                    size={iconSizes[size]}
                    strokeWidth={2.2}
                    className={toneClasses[tone]}
                />
            )}
            <Title className={cn('font-bold text-home-text-primary', titleSizes[size])}>
                {title}
            </Title>
            {description && (
                <p className='max-w-[34rem] text-home-body text-home-text-secondary'>
                    {description}
                </p>
            )}
            {action && <div className='mt-2'>{action}</div>}
        </div>
    );
};
