import type { TextareaHTMLAttributes } from 'react';

import { cn } from './cn';
import { transitionFast } from './styles';

/** Size steps for {@link TextArea}. Mirrors {@link TextInputSize} so a form can mix the two. */
export type TextAreaSize = 'md' | 'lg';

/** Props for {@link TextArea}. */
export interface TextAreaProps extends Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'size'> {
    /** Size step. Defaults to `'md'`. */
    size?: TextAreaSize;
    /** Error state. Draws the invalid border and sets `aria-invalid`. */
    invalid?: boolean;
    className?: string;
}

const sizeClasses: Record<TextAreaSize, string> = {
    md: 'px-4 py-3 text-home-body',
    lg: 'px-5 py-4 text-home-body-l',
};

/**
 * A native multiline input in Varde chrome.
 *
 * Native `<textarea>` for the same reason {@link TextInput} is a native `<input>`: there is nothing
 * a widget library adds here that a browser does not already own, and going native keeps IME,
 * spellcheck, autofill and the mobile keyboard working without a wrapper in between.
 *
 * The one visual departure from `TextInput` is that the border sits on the element itself rather
 * than on a flex wrapper. A textarea is resizable and grows, and a wrapper that has to track that
 * height is a wrapper that eventually does not.
 *
 * `resize-y` rather than the browser default `resize: both`: horizontal resizing inside a form
 * column breaks the layout for everything below it, and on a wall tablet the drag handle is a
 * target somebody hits by accident while scrolling.
 */
export const TextArea = ({
    size = 'md',
    invalid = false,
    rows = 4,
    className,
    ...rest
}: TextAreaProps) => (
    <textarea
        rows={rows}
        aria-invalid={invalid || undefined}
        className={cn(
            'w-full resize-y rounded-home-md border-2 bg-home-surface shadow-home-xs',
            'text-home-text-primary outline-none placeholder:text-home-text-tertiary',
            transitionFast,
            'focus:shadow-[var(--home-ring-focus)]',
            invalid
                ? 'border-home-overdue-fill'
                : 'border-home-border-default focus:border-home-border-focus',
            rest.disabled && 'cursor-not-allowed bg-home-subtle opacity-70 shadow-none',
            sizeClasses[size],
            className
        )}
        {...rest}
    />
);
