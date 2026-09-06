import { useMemo } from 'react';

import {
    Button,
    Card,
    EmptyState,
    Field,
    NoAnswerNotice,
    PageHeader,
    Select,
    Toggle,
    cn,
    errorText,
    helperText,
} from 'Components';
import strings, { format } from 'Strings';

import { NotificationKind } from '../NotificationKind';
import {
    formatHour,
    hasUnsavedQuietHours,
    hourChoices,
    preferenceRows,
    wrapsMidnight,
    type PreferencesLike,
    type QuietWindow,
} from './notificationSettingsState';

/** Props for {@link NotificationSettingsView}. */
export interface NotificationSettingsViewProps {
    /** The signed-in member's settings as the server resolved them. */
    preferences: PreferencesLike | undefined;
    /** The preferences query has not answered yet. */
    isLoadingPreferences: boolean;
    /**
     * Neither query is coming back.
     *
     * ⚠ Distinct from `preferenceProblems` and `quietHoursProblems`, which carry what the SERVER said
     * about a save. This is the case where it said nothing at all — see `queryReachState.ts`. One
     * flag for the page rather than one per panel, because the failure it names is the LAN and the
     * LAN does not drop for one query.
     */
    hasNoAnswer: boolean;
    /** Asks the house for both answers again. */
    onTryAgain: () => void;
    /** The kind whose switch is in flight, if any. */
    savingKind?: NotificationKind;
    /** Server messages from a preference that came back refused. */
    preferenceProblems: readonly string[];
    /** Records that the member wants, or does not want, to hear about a kind. */
    onChoose: (kind: NotificationKind, enabled: boolean) => void;

    /** Whether to offer the quiet-hours controls at all. */
    mayChoose: boolean;
    /** The window in force, or nothing when the query has not answered. */
    current: QuietWindow | undefined;
    /** The quiet-hours query has not answered yet. */
    isLoadingQuietHours: boolean;
    /** What the pickers currently hold. */
    chosen: QuietWindow;
    /** The quiet-hours command is in flight. */
    isSavingQuietHours: boolean;
    /** The last save went through and nothing has been changed since. */
    quietHoursSaved: boolean;
    /** Server messages from a window that came back refused. */
    quietHoursProblems: readonly string[];
    /** Moves one of the two pickers. */
    onQuietHoursChange: (window: QuietWindow) => void;
    /** Sends the window to the household. */
    onSaveQuietHours: () => void;
}

const sectionHeading = 'text-home-title-s font-bold text-home-text-primary';

/**
 * What one switch is called and what turning it on means.
 *
 * Read inside a render, so switching language re-reads the tree rather than freezing whichever one
 * the bundle booted in. Exhaustive over `NotificationKind` so a kind added later is a compile error
 * here rather than a nameless switch on a settings screen.
 */
const wordingFor = (kind: NotificationKind) => {
    const kindCopy = strings.notifications.settings.preferences.kind;

    switch (kind) {
        case NotificationKind.choreCompleted:
            return kindCopy.choreCompleted;
        case NotificationKind.rewardClaimed:
            return kindCopy.rewardClaimed;
        case NotificationKind.rewardSettled:
            return kindCopy.rewardSettled;
        case NotificationKind.memberJoined:
            return kindCopy.memberJoined;
        case NotificationKind.memberSteppedBack:
            return kindCopy.memberSteppedBack;
        case NotificationKind.memberRejoined:
            return kindCopy.memberRejoined;
        case NotificationKind.memberRoleChanged:
            return kindCopy.memberRoleChanged;
        case NotificationKind.taskAssigned:
            return kindCopy.taskAssigned;
        case NotificationKind.none:
        default:
            return kindCopy.other;
    }
};

/**
 * Who hears about what, and when the house is left alone.
 *
 * Two panels that answer two different questions and are deliberately not merged: the switches are
 * one member's own answer, the window is the whole household's. Putting a household setting inside a
 * personal list would invite a per-member quiet hour, which is exactly what `QuietHours` refuses —
 * the thing being protected is a shared wall tablet, not a preference.
 *
 * Nothing on this screen enrols anybody in anything. Decision D15 rules the module pull-only, so
 * there is no permission prompt, no "enable notifications", and no subscription to register — the
 * commands to do any of that do not exist, which is what makes the absence structural rather than an
 * omission.
 */
export const NotificationSettingsView = ({
    preferences,
    isLoadingPreferences,
    hasNoAnswer,
    onTryAgain,
    savingKind,
    preferenceProblems,
    onChoose,
    mayChoose,
    current,
    isLoadingQuietHours,
    chosen,
    isSavingQuietHours,
    quietHoursSaved,
    quietHoursProblems,
    onQuietHoursChange,
    onSaveQuietHours,
}: NotificationSettingsViewProps) => {
    const copy = strings.notifications.settings;
    const rows = preferenceRows(preferences);
    const hours = useMemo(() => hourChoices(), []);

    // Once the house has stopped answering, "Ser etter …" is a claim the screen can no longer make.
    // Both panels then fall through to the `unanswered` line their own authors wrote for this exact
    // moment and which, until there was a deadline, nothing could ever reach.
    const stillLookingForPreferences = isLoadingPreferences && !hasNoAnswer;
    const stillLookingForQuietHours = isLoadingQuietHours && !hasNoAnswer;

    return (
        <div className='flex flex-col gap-5'>
            <PageHeader title={copy.title} subtitle={copy.subtitle} />

            {hasNoAnswer && (
                <NoAnswerNotice
                    message={strings.common.noAnswer.child.line}
                    onTryAgain={onTryAgain}
                    size='child'
                />
            )}

            <Card padding='md' className='flex flex-col gap-3'>
                <h2 className={sectionHeading}>{copy.preferences.heading}</h2>
                <p className={helperText}>{copy.preferences.hint}</p>

                {rows.length === 0 && (
                    <EmptyState
                        icon={stillLookingForPreferences ? 'clock' : 'bell-off'}
                        size='sm'
                        title={
                            stillLookingForPreferences
                                ? copy.preferences.looking
                                : copy.preferences.unanswered
                        }
                    />
                )}

                {rows.map((row) => {
                    const wording = wordingFor(row.kind);
                    return (
                        <Toggle
                            key={row.kind}
                            checked={row.enabled}
                            disabled={savingKind !== undefined}
                            label={wording.label}
                            description={wording.description}
                            onChange={(enabled) => onChoose(row.kind, enabled)}
                        />
                    );
                })}

                {preferenceProblems.length > 0 && (
                    <div role='alert' className='flex flex-col gap-1'>
                        {preferenceProblems.map((problem) => (
                            <p key={problem} className={errorText}>
                                {problem}
                            </p>
                        ))}
                    </div>
                )}
            </Card>

            <Card padding='md' className='flex flex-col gap-4'>
                <div className='flex flex-col gap-1'>
                    <h2 className={sectionHeading}>{copy.quietHours.heading}</h2>
                    <p className={helperText}>{copy.quietHours.hint}</p>
                </div>

                {!current && (
                    <EmptyState
                        icon='clock'
                        size='sm'
                        title={
                            stillLookingForQuietHours
                                ? copy.quietHours.looking
                                : copy.quietHours.unanswered
                        }
                    />
                )}

                {current && !mayChoose && (
                    <div className='flex flex-col gap-1'>
                        <p className='text-home-body text-home-text-primary'>
                            {format(copy.quietHours.window, {
                                from: formatHour(current.from),
                                until: formatHour(current.until),
                            })}
                        </p>
                        {wrapsMidnight(current) && (
                            <p className={helperText}>{copy.quietHours.overnight}</p>
                        )}
                        <p className={helperText}>{copy.quietHours.readOnly}</p>
                    </div>
                )}

                {current && mayChoose && (
                    <>
                        <div className='flex flex-wrap items-end gap-4'>
                            <Field
                                label={copy.quietHours.from}
                                className='min-w-[10rem] flex-1'
                            >
                                {({ id }) => (
                                    <Select
                                        id={id}
                                        value={chosen.from}
                                        options={hours}
                                        disabled={isSavingQuietHours}
                                        onChange={(from) =>
                                            onQuietHoursChange({ ...chosen, from })
                                        }
                                    />
                                )}
                            </Field>

                            <Field
                                label={copy.quietHours.until}
                                className='min-w-[10rem] flex-1'
                            >
                                {({ id }) => (
                                    <Select
                                        id={id}
                                        value={chosen.until}
                                        options={hours}
                                        disabled={isSavingQuietHours}
                                        onChange={(until) =>
                                            onQuietHoursChange({ ...chosen, until })
                                        }
                                    />
                                )}
                            </Field>
                        </div>

                        <div className='flex flex-col gap-1'>
                            <p className='text-home-body text-home-text-primary'>
                                {format(copy.quietHours.window, {
                                    from: formatHour(chosen.from),
                                    until: formatHour(chosen.until),
                                })}
                            </p>
                            {wrapsMidnight(chosen) && (
                                <p className={helperText}>{copy.quietHours.overnight}</p>
                            )}
                        </div>

                        <div className='flex flex-wrap items-center justify-end gap-3'>
                            {quietHoursSaved && (
                                <p
                                    className={cn(helperText, 'text-home-done-ink')}
                                    role='status'
                                >
                                    {copy.quietHours.saved}
                                </p>
                            )}
                            <Button
                                variant='primary'
                                size='lg'
                                loading={isSavingQuietHours}
                                disabled={!hasUnsavedQuietHours(chosen, current)}
                                onClick={onSaveQuietHours}
                            >
                                {isSavingQuietHours
                                    ? copy.quietHours.saving
                                    : copy.quietHours.save}
                            </Button>
                        </div>

                        {quietHoursProblems.length > 0 && (
                            <div role='alert' className='flex flex-col gap-1'>
                                {quietHoursProblems.map((problem) => (
                                    <p key={problem} className={errorText}>
                                        {problem}
                                    </p>
                                ))}
                            </div>
                        )}
                    </>
                )}
            </Card>
        </div>
    );
};
