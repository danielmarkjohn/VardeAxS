import { Avatar } from './Avatar';
import { cn } from './cn';
import { Icon } from './Icon';
import { pressable, transitionFast } from './styles';

/**
 * The avatar artwork a household member can choose from.
 *
 * Stored as a stable key (`'fox'`), never as an image path or an emoji, so the
 * artwork can be redrawn without rewriting history — see `Home.Common.Avatar`.
 * The images themselves live in `public/avatars/<key>.svg`; `Avatar` falls back
 * to a letter on the member's identity colour if one is missing, so this list
 * can grow ahead of the artwork.
 *
 * Concrete animals and characters rather than abstract shapes: a seven-year-old
 * picking a sign-in identity needs something she can NAME, because "I am the
 * fox" is what she will remember at the tablet tomorrow.
 */
export interface AvatarOption {
    /** The stored key. */
    key: string;
    /** What it is called out loud. */
    label: string;
}

/** The built-in avatar catalogue. */
export const avatarCatalogue: AvatarOption[] = [
    { key: 'fox', label: 'Fox' },
    { key: 'cat', label: 'Cat' },
    { key: 'dog', label: 'Dog' },
    { key: 'owl', label: 'Owl' },
    { key: 'bear', label: 'Bear' },
    { key: 'rabbit', label: 'Rabbit' },
    { key: 'frog', label: 'Frog' },
    { key: 'penguin', label: 'Penguin' },
    { key: 'dragon', label: 'Dragon' },
    { key: 'unicorn', label: 'Unicorn' },
    { key: 'astronaut', label: 'Astronaut' },
    { key: 'robot', label: 'Robot' },
];

/** Props for {@link AvatarPicker}. */
export interface AvatarPickerProps {
    /** The chosen avatar key. */
    value: string | null | undefined;
    /** Called with the chosen key. */
    onChange: (key: string) => void;
    /** Which avatars to offer. Defaults to {@link avatarCatalogue}. */
    options?: AvatarOption[];
    /** Keys already taken by other members — shown, but not selectable. */
    taken?: string[];
    /** Disable the whole control. */
    disabled?: boolean;
    /** Error state. */
    invalid?: boolean;
    /** Accessible name for the group. */
    ariaLabel?: string;
    className?: string;
}

/**
 * The avatar chooser, used when adding a member and when a member changes their
 * own picture.
 *
 * Taken avatars are shown greyed with a padlock rather than hidden: a child
 * looking for the fox needs to see that the fox exists and belongs to her
 * brother, otherwise the grid silently changes shape between visits and she
 * cannot navigate it from memory.
 */
export const AvatarPicker = ({
    value,
    onChange,
    options = avatarCatalogue,
    taken = [],
    disabled = false,
    invalid = false,
    ariaLabel = 'Choose a picture',
    className,
}: AvatarPickerProps) => (
    <div
        role='radiogroup'
        aria-label={ariaLabel}
        aria-invalid={invalid || undefined}
        className={cn('grid grid-cols-3 gap-3 sm:grid-cols-4', className)}
    >
        {options.map(option => {
            const selected = value === option.key;
            const isTaken = !selected && taken.includes(option.key);

            return (
                <button
                    key={option.key}
                    type='button'
                    role='radio'
                    aria-checked={selected}
                    aria-label={isTaken ? `${option.label}, already taken` : option.label}
                    disabled={disabled || isTaken}
                    onClick={() => onChange(option.key)}
                    className={cn(
                        'relative flex flex-col items-center gap-2 rounded-home-lg border-2 p-3',
                        transitionFast,
                        pressable,
                        'home-focus-ring',
                        selected
                            ? 'border-home-primary-500 bg-home-primary-50'
                            : 'border-home-border-default bg-home-surface hover:bg-home-subtle',
                        isTaken && 'cursor-not-allowed opacity-45 hover:bg-home-surface active:scale-100',
                        invalid && !selected && 'border-home-overdue-border'
                    )}
                >
                    <Avatar name={option.label} avatar={option.key} seed={option.key} size='lg' ring={false} />
                    <span className='text-home-body-s font-semibold text-home-text-secondary'>
                        {option.label}
                    </span>
                    {isTaken && (
                        <Icon
                            name='lock'
                            size={20}
                            className='absolute right-2 top-2 text-home-locked-ink'
                        />
                    )}
                    {selected && (
                        <Icon
                            name='check-circle'
                            size={24}
                            className='absolute right-2 top-2 text-home-primary-500'
                        />
                    )}
                </button>
            );
        })}
    </div>
);
