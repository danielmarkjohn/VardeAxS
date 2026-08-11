/*
 * ─────────────────────────────────────────────────────────────────────────────────────────────────
 * The device's own settings — language, palette, size — and the one control that reaches them.
 * ─────────────────────────────────────────────────────────────────────────────────────────────────
 *
 * These three are not features. They are how a device is set up when it joins the household, and
 * after that nobody touches them for months. They lived in a row of their own ABOVE the page title
 * on every `/house/*` and `/parent/*` screen, which put a theme button and two language buttons in
 * front of the thing the person actually came for, on the surface that is on display in a kitchen
 * all day. One wordless affordance replaces the row.
 *
 * Chrome rather than feature UI, which is why it sits in the design system next to
 * {@link LanguageToggle} rather than in a slice folder: it belongs to no module, both shells draw
 * it, and the alternative is the same three controls written twice.
 *
 * ✅ There is exactly one copy of these controls now. `MemberPicker` carried its own inline set for a
 * while, on the reasoning that a device is set up at the sign-in screen; it opens this panel through
 * {@link DeviceSettingsButton} instead, as both shells do.
 *
 * ⚠ Keep it that way, and note the one case that nearly gets lost: the button renders on the picker
 * **even while the household is still empty**. That is the single moment somebody genuinely needs
 * the language switch and has nowhere else to find it, so a guard that hides device chrome behind
 * "are there any members yet" locks a Norwegian household out of Norwegian on first boot.
 */

import { useState } from 'react';

import {
    useDeviceLook,
    useSurfaceMode,
    useTheme,
    type LookName,
    type SurfaceMode,
    type Theme,
} from 'DesignSystem';
import strings from 'Strings';

import { IconButton } from './Button';
import { cn } from './cn';
import { LanguageToggle } from './LanguageToggle';
import { SegmentedControl, type SegmentedOption } from './SegmentedControl';
import { Sheet } from './Sheet';

/** Props for {@link DeviceSettingsPanel}. */
export interface DeviceSettingsPanelProps {
    className?: string;
}

/**
 * Language, colours and size, in that order.
 *
 * **Language is first and must stay first.** It is the only one of the three a seven-year-old ever
 * needs, and the situation she needs it in is that somebody left the app in English — so she cannot
 * read her way down past two other settings to find it. The two buttons are endonyms (`Norsk`,
 * `English`) in both trees for the same reason, and they are `child`-sized here rather than the
 * 44 px chrome size they were in the old header row.
 *
 * The palette shows which one is *painted* rather than which one was *asked for*, because the stored
 * preference starts as `'system'` and a segmented control with neither option lit is a control that
 * looks broken on first run. Tapping pins the choice, which is what the old toggle did too.
 *
 * Size is here and was nowhere: it is a property of the device rather than of the person — a 10"
 * wall tablet and a 10" tablet held in a lap report the same viewport and need very different type
 * sizes, so no media query can tell them apart and the household has to say which this is
 * (UX.md §4.3). Until now the only place to say it was the sign-in screen, which a wall tablet with
 * a thirty-day cookie reaches roughly once a month.
 */
export const DeviceSettingsPanel = ({ className }: DeviceSettingsPanelProps) => {
    const { theme, setPreference } = useTheme();
    const { surface, setSurface } = useSurfaceMode();
    const { look, setLook } = useDeviceLook();

    const themeOptions: readonly SegmentedOption<Theme>[] = [
        { value: 'light', label: strings.app.theme.light },
        { value: 'dark', label: strings.app.theme.dark },
    ];

    const surfaceOptions: readonly SegmentedOption<SurfaceMode>[] = [
        { value: 'phone', label: strings.app.surface.phone },
        { value: 'kiosk', label: strings.app.surface.kiosk },
        { value: 'desktop', label: strings.app.surface.desktop },
    ];

    const lookOptions: readonly SegmentedOption<LookName>[] = [
        { value: 'blueberry', label: strings.household.preferences.look.blueberry },
        { value: 'rose', label: strings.household.preferences.look.rose },
        { value: 'fjord', label: strings.household.preferences.look.fjord },
        { value: 'sand', label: strings.household.preferences.look.sand },
    ];

    return (
        <div className={cn('flex flex-col gap-6', className)}>
            <LanguageToggle size='child' />

            <SegmentedControl
                label={strings.app.settings.theme}
                value={theme}
                options={themeOptions}
                onChange={setPreference}
                size='child'
            />

            {/*
                The device's own look, and the reason it is here rather than only on a member's
                settings screen: the kiosk idles out after 90 seconds, so the surface actually on the
                kitchen wall for about sixteen hours a day is the member picker, SIGNED OUT.
                `MemberPresentationProvider` mounts inside `SignedIn`, so no per-member look can ever
                reach it. Without this control the screen the household looks at most would be the
                one screen nobody can make theirs.

                Last of the four deliberately. Language stays first because it is the only one a
                seven-year-old ever urgently needs; this is the one she will most enjoy, which is not
                the same thing and does not outrank it.

                ⚠ Not the shared-speaker problem D19 refused: a look is visible, instantly
                reversible, addressed to whoever is standing in front of it, and carries no
                comparison — exactly like the theme and size already above it. */}
            <SegmentedControl
                label={strings.app.settings.look}
                value={look}
                options={lookOptions}
                onChange={setLook}
                size='child'
            />

            <SegmentedControl
                label={strings.app.settings.surface}
                value={surface}
                options={surfaceOptions}
                onChange={setSurface}
                size='child'
            />
        </div>
    );
};

/** Props for {@link DeviceSettingsButton}. */
export interface DeviceSettingsButtonProps {
    className?: string;
}

/**
 * The one affordance the device settings sit behind.
 *
 * **Icon-only, and deliberately so.** Every other control on a child surface is icon-first with the
 * word beside it (UX.md §5.3), and this is the single exception the rule has to make for itself: a
 * word on this button is written in whichever language the app is currently showing, which is
 * exactly the thing somebody opening it is trying to change. A gear carries no language. The word
 * is still there for assistive technology, through `IconButton`'s mandatory `label`.
 *
 * `child`-sized rather than the 44 px the nav pills beside it use, because a seven-year-old reaching
 * the language switch is the case this control exists for and `tap-child` is the size at which she
 * hits reliably. It is the largest thing in the row on purpose.
 */
export const DeviceSettingsButton = ({ className }: DeviceSettingsButtonProps) => {
    const [open, setOpen] = useState(false);

    return (
        <>
            <IconButton
                icon='settings'
                label={strings.app.settings.open}
                variant='secondary'
                size='child'
                pill
                aria-haspopup='dialog'
                onClick={() => setOpen(true)}
                className={cn('shrink-0', className)}
            />

            <Sheet
                open={open}
                onClose={() => setOpen(false)}
                title={strings.app.settings.title}
                subtitle={strings.app.settings.subtitle}
            >
                <DeviceSettingsPanel />
            </Sheet>
        </>
    );
};
