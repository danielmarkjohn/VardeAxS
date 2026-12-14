import { useState } from 'react';

import { cn } from './cn';
import { memberColorClasses, resolveMemberColor, type MemberColor } from './memberColors';

/** Size steps for {@link Avatar}. */
export type AvatarSize = 'sm' | 'md' | 'lg' | 'xl' | 'picker';

/** Props for {@link Avatar}. */
export interface AvatarProps {
    /** The member's display name — drives the fallback initial and the accessible name. */
    name: string;
    /**
     * The avatar key stored on the member (`'fox'`, `'astronaut'`, …). Resolved
     * to `/avatars/<key>.svg`. When it is missing or fails to load, the member's
     * initial on their identity colour is drawn instead — a child must never see
     * a broken-image glyph where her own face should be.
     */
    avatar?: string | null;
    /** The member's identity colour. Falls back to a stable hash of `seed`. */
    color?: MemberColor | string | null;
    /** Seed for the fallback colour — pass the member id, never the name. */
    seed?: string;
    /** Size step. Defaults to `'md'`. */
    size?: AvatarSize;
    /** Draw the identity-colour ring. Defaults to `true`. */
    ring?: boolean;
    /** Draw the stronger selected ring (member picker, "this is you"). */
    selected?: boolean;
    className?: string;
}

/** Where avatar artwork is served from. Kept in one place so it is easy to move. */
export const avatarSrc = (key: string): string => `${import.meta.env.BASE_URL}avatars/${key}.svg`;

const containerSizes: Record<AvatarSize, string> = {
    sm: 'size-10',
    md: 'size-14',
    lg: 'size-20',
    xl: 'size-28',
    picker: 'size-36',
};

const initialSizes: Record<AvatarSize, string> = {
    sm: 'text-home-body',
    md: 'text-home-title-s',
    lg: 'text-home-title-m',
    xl: 'text-home-title-l',
    picker: 'text-home-display',
};

const ringSizes: Record<AvatarSize, string> = {
    sm: 'ring-2',
    md: 'ring-[3px]',
    lg: 'ring-4',
    xl: 'ring-4',
    picker: 'ring-[6px]',
};

/** First letter of the name, uppercased. `'?'` when there is nothing to take. */
const initialOf = (name: string): string => {
    const trimmed = name.trim();
    return trimmed.length > 0 ? trimmed[0].toUpperCase() : '?';
};

/**
 * A household member's face.
 *
 * This is the most important single element in the app: it is how a child who
 * cannot yet read reliably signs in, finds her own column on the board, and
 * recognises her own row in the payout queue. It therefore always carries two
 * redundant signals — the picture and the identity colour — and is always
 * accompanied by the name in text wherever it stands alone.
 */
export const Avatar = ({
    name,
    avatar,
    color,
    seed,
    size = 'md',
    ring = true,
    selected = false,
    className,
}: AvatarProps) => {
    const [imageFailed, setImageFailed] = useState(false);
    const identity = resolveMemberColor(color, seed ?? name);
    const colors = memberColorClasses[identity];
    const showImage = Boolean(avatar) && !imageFailed;

    return (
        <span
            role='img'
            aria-label={name}
            className={cn(
                'inline-flex items-center justify-center shrink-0 overflow-hidden rounded-home-pill',
                'font-bold leading-none select-none',
                containerSizes[size],
                colors.soft,
                ring && cn(
                    ringSizes[size],
                    'ring-offset-2 ring-offset-home-canvas',
                    selected ? 'ring-home-primary-500' : colors.ring
                ),
                className
            )}
        >
            {showImage ? (
                <img
                    src={avatarSrc(avatar as string)}
                    alt=''
                    aria-hidden='true'
                    onError={() => setImageFailed(true)}
                    className='size-full object-cover'
                />
            ) : (
                <span aria-hidden='true' className={cn(initialSizes[size], colors.ink)}>
                    {initialOf(name)}
                </span>
            )}
        </span>
    );
};
