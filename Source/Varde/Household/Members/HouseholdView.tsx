import type { ReactNode } from 'react';

import {
    Avatar,
    Button,
    Card,
    EmptyState,
    PageHeader,
    PlainList,
    Toolbar,
    cn,
    helperText,
    memberColorClasses,
    memberColorLabels,
    resolveMemberColor,
} from 'Components';
import type { SurfaceMode } from 'DesignSystem';
import strings, { format } from 'Strings';

import { PeriodsPanel } from '../Periods/Register/PeriodsPanel';
import type { Member } from './Listing/Listing';
import { orderedMembers, roleLabelKey } from './householdPageState';

/** Props for {@link HouseholdView}. */
export interface HouseholdViewProps {
    /** Every member of the household. */
    members: readonly Member[];
    /** The query has not answered yet. */
    isLoading: boolean;
    /** Which surface this is being drawn on. Only `desktop` gets the table; see {@link MemberCards}. */
    surface: SurfaceMode;
    /** Opens the add-member form. */
    onAddMember: () => void;
    /** Opens the sign-in code sheet for one member. */
    onChangeCode: (member: Member) => void;
    /** Opens the role sheet for one member. */
    onChangeRole: (member: Member) => void;
    /** Opens the reversible step-back confirmation for one member. */
    onStepBack: (member: Member) => void;
    /** Welcomes a stepped-back member onto the active surfaces again. */
    onRejoin: (member: Member) => void;
    /** The member whose return command is in flight. */
    rejoiningMemberId?: string;
    /** What a refused return said. */
    problems: readonly string[];
}

const headerCell =
    'px-4 py-3 text-left text-home-caption font-bold uppercase tracking-[0.07em] text-home-text-tertiary whitespace-nowrap';
const bodyCell = 'px-4 py-3 align-middle text-home-body-s text-home-text-primary';

/** One member's colour, as both surfaces draw it: a swatch that decorates and a word that informs. */
const MemberColour = ({ memberId }: { memberId: string }) => {
    const colour = resolveMemberColor(undefined, memberId);

    return (
        <span className='flex items-center gap-2'>
            {/*
             * The swatch is decoration; the word beside it is the information. Colour is never the
             * only signal — see UX.md §5.4.
             */}
            <span
                aria-hidden='true'
                className={cn(
                    'inline-block size-4 rounded-home-pill',
                    memberColorClasses[colour].fill,
                )}
            />
            {memberColorLabels[colour]}
        </span>
    );
};

/** One labelled fact on a member card, in the words the table would have used as a column. */
const Detail = ({ label, children }: { label: string; children: ReactNode }) => (
    <div className='flex flex-col gap-1'>
        <dt className='text-home-caption font-bold tracking-[0.07em] text-home-text-tertiary uppercase'>
            {label}
        </dt>
        <dd className='m-0 text-home-body-s text-home-text-primary'>{children}</dd>
    </div>
);

/** The controls belonging to one member row or card. */
const MemberActions = ({
    member,
    compact,
    rejoining,
    rejoinDisabled,
    onChangeCode,
    onChangeRole,
    onStepBack,
    onRejoin,
}: {
    member: Member;
    compact: boolean;
    rejoining: boolean;
    rejoinDisabled: boolean;
    onChangeCode: (member: Member) => void;
    onChangeRole: (member: Member) => void;
    onStepBack: (member: Member) => void;
    onRejoin: (member: Member) => void;
}) => {
    const h = strings.parent.household;
    const size = compact ? 'sm' : 'child';
    const className = compact ? undefined : 'w-full';

    if (!member.isHere) {
        return (
            <Button
                variant='primary'
                size={size}
                className={className}
                loading={rejoining}
                disabled={rejoinDisabled}
                aria-label={format(h.rejoin.actionFor, { name: member.name })}
                onClick={() => onRejoin(member)}
            >
                {h.rejoin.action}
            </Button>
        );
    }

    return (
        <>
            <Button
                variant='secondary'
                size={size}
                className={className}
                aria-label={format(h.role.changeFor, { name: member.name })}
                onClick={() => onChangeRole(member)}
            >
                {h.role.change}
            </Button>
            <Button
                variant='secondary'
                size={size}
                iconLeft='lock'
                className={className}
                aria-label={format(h.code.changeFor, { name: member.name })}
                onClick={() => onChangeCode(member)}
            >
                {h.code.change}
            </Button>
            <Button
                variant='ghost'
                size={size}
                className={className}
                aria-label={format(h.stepBack.actionFor, { name: member.name })}
                onClick={() => onStepBack(member)}
            >
                {h.stepBack.action}
            </Button>
        </>
    );
};

/**
 * The household as one card per member — the shape for every surface that is not a desktop.
 *
 * ⚠ **This screen drew the table at every width, and the cost fell on the controls it exists to
 * offer.** Measured at 390 px before this: a 564 px table inside a 356 px `overflow-x-auto`, with
 * **Endre** — the sign-in-code action — at x=412, right edge 520, `offScreen: true` on all three
 * rows. A parent on a phone had to discover a sideways scroll to reach it, and nothing on screen
 * says the scroll is there.
 *
 * **The condition is `surface === 'desktop'`, and the direction matters.** Two sibling screens
 * shipped this defect by naming the surface they happened to measure on — `!kiosk` reads as "every
 * other surface is fine" and quietly includes the phone, which is what `getStoredSurfaceMode()`
 * returns by default. The argument for a card has never been about the kiosk or the phone
 * specifically: **it is about narrowness.** Both non-desktop surfaces are drawn into a content
 * column that cannot hold four columns of table, the kiosk because its type is set 25 % larger and
 * the phone because it is 390 px wide. So the table is the desktop's shape and nothing else's, and
 * the condition says exactly that.
 *
 * ⚠ The reasoning is restated here rather than deferred to `ChoreCards`, deliberately. `RewardsView`
 * pointed at that explanation instead of carrying its own, so when the explanation turned out to
 * name the wrong property this file would have inherited the error — a cross-reference to an
 * argument is a dependency on that argument being right.
 *
 * Dropping columns instead was rejected for the same reason it was there: a parent opens this screen
 * to see who has a code, and the code column is the one that falls off the end.
 */
const MemberCards = ({
    rows,
    rejoiningMemberId,
    onChangeCode,
    onChangeRole,
    onStepBack,
    onRejoin,
}: {
    rows: readonly Member[];
    rejoiningMemberId?: string;
    onChangeCode: (member: Member) => void;
    onChangeRole: (member: Member) => void;
    onStepBack: (member: Member) => void;
    onRejoin: (member: Member) => void;
}) => {
    const h = strings.parent.household;

    return (
        <PlainList className='flex flex-col gap-4' ariaLabel={h.subtitle}>
            {rows.map((member) => {
                const memberId = String(member.id);

                return (
                    <li key={memberId}>
                        <Card padding='md' className='flex flex-col gap-4'>
                            {/* An `h2`, not an `h3`. The `PageHeader`'s `h1` is the page's only
                                other heading, so an `h3` here would skip a level. */}
                            <h2 className='flex items-center gap-3'>
                                <Avatar
                                    name={member.name}
                                    avatar={member.avatar}
                                    seed={memberId}
                                    size='sm'
                                />
                                <span className='min-w-0 text-home-title-s font-semibold break-words text-home-text-primary'>
                                    {member.name}
                                </span>
                            </h2>

                            <dl className='m-0 grid grid-cols-2 gap-x-4 gap-y-3'>
                                <Detail label={h.columns.role}>
                                    {strings.parent.roles[roleLabelKey(member.role)]}
                                </Detail>
                                <Detail label={h.columns.colour}>
                                    <MemberColour memberId={memberId} />
                                </Detail>
                                <Detail label={h.columns.signInCode}>
                                    {member.requiresPin ? h.code.has : h.code.none}
                                </Detail>
                                <Detail label={h.columns.status}>
                                    {member.isHere
                                        ? h.presence.here
                                        : h.presence.steppedBack}
                                </Detail>
                            </dl>

                            <div className='flex flex-col gap-2'>
                                <MemberActions
                                    member={member}
                                    compact={false}
                                    rejoining={rejoiningMemberId === memberId}
                                    rejoinDisabled={
                                        rejoiningMemberId !== undefined &&
                                        rejoiningMemberId !== memberId
                                    }
                                    onChangeCode={onChangeCode}
                                    onChangeRole={onChangeRole}
                                    onStepBack={onStepBack}
                                    onRejoin={onRejoin}
                                />
                            </div>
                        </Card>
                    </li>
                );
            })}
        </PlainList>
    );
};

/**
 * Household administration.
 *
 * The only surface in Varde allowed to be a table, and the only one an administrator opens on a
 * desktop — this is the setup loop that runs perhaps four times a year (UX.md §2.3).
 *
 * ⚠ **The sign-in code column shows `RequiresPin` and nothing else.** `MemberCredential` deliberately
 * has no query method — that absence is the entire mechanism keeping the PIN verifier off the wire —
 * so there is nothing here derived from the hash: not its length, not a masked form of it, not
 * whether it was set recently. `Member.RequiresPin` is a bare boolean projected from `MemberPinSet`
 * and `MemberPinCleared`, and the only question it answers is "will this member be asked for a code".
 *
 * The action beside it is `Household/Members/SetPin`. This administrator surface may change anyone's
 * code; the command also admits a member changing their own code from `/progress`, and its validator
 * is the authority that keeps those two callers distinct. The same rows now carry the role and
 * reversible presence controls, whose commands remain administrator-only at the server.
 */
export const HouseholdView = ({
    members,
    isLoading,
    surface,
    onAddMember,
    onChangeCode,
    onChangeRole,
    onStepBack,
    onRejoin,
    rejoiningMemberId,
    problems,
}: HouseholdViewProps) => {
    const h = strings.parent.household;
    const rows = orderedMembers(members);

    // The table is the desktop's shape and nothing else's — see `MemberCards` for the measurements
    // and for why this names the desktop rather than the surface it was found on.
    const table = surface === 'desktop';

    return (
        <div className='flex flex-col gap-5'>
            <PageHeader
                title={h.title}
                subtitle={h.subtitle}
                actions={
                    <Button variant='primary' iconLeft='plus' onClick={onAddMember}>
                        {h.addMember}
                    </Button>
                }
            />

            {rows.length > 0 && (
                <Toolbar ariaLabel={h.title}>
                    <span className='text-home-body-s text-home-text-secondary'>
                        {format(h.memberCount, { count: rows.length })}
                    </span>
                </Toolbar>
            )}

            {isLoading && rows.length === 0 && (
                <EmptyState icon='clock' title={strings.parent.shared.loading} />
            )}

            {!isLoading && rows.length === 0 && (
                <EmptyState
                    icon='users'
                    title={h.empty.title}
                    description={h.empty.description}
                    action={
                        <Button variant='primary' iconLeft='plus' onClick={onAddMember}>
                            {h.addMember}
                        </Button>
                    }
                />
            )}

            {rows.length > 0 && !table && (
                <MemberCards
                    rows={rows}
                    rejoiningMemberId={rejoiningMemberId}
                    onChangeCode={onChangeCode}
                    onChangeRole={onChangeRole}
                    onStepBack={onStepBack}
                    onRejoin={onRejoin}
                />
            )}

            {rows.length > 0 && table && (
                <Card padding='none' className='overflow-hidden'>
                    <div className='overflow-x-auto'>
                        <table className='w-full border-collapse'>
                            <caption className='sr-only'>{h.subtitle}</caption>
                            <thead className='bg-home-subtle'>
                                <tr className='border-b border-home-border-default'>
                                    <th scope='col' className={headerCell}>
                                        {h.columns.member}
                                    </th>
                                    <th scope='col' className={headerCell}>
                                        {h.columns.role}
                                    </th>
                                    <th scope='col' className={headerCell}>
                                        {h.columns.colour}
                                    </th>
                                    <th scope='col' className={headerCell}>
                                        {h.columns.signInCode}
                                    </th>
                                    <th scope='col' className={headerCell}>
                                        {h.columns.status}
                                    </th>
                                    <th scope='col' className={headerCell}>
                                        {h.columns.actions}
                                    </th>
                                </tr>
                            </thead>
                            <tbody className='divide-y divide-home-border-subtle'>
                                {rows.map((member) => {
                                    const memberId = String(member.id);

                                    return (
                                        <tr key={memberId}>
                                            <th
                                                scope='row'
                                                className={cn(bodyCell, 'text-left')}
                                            >
                                                <span className='flex items-center gap-3'>
                                                    <Avatar
                                                        name={member.name}
                                                        avatar={member.avatar}
                                                        seed={memberId}
                                                        size='sm'
                                                    />
                                                    <span className='font-semibold'>
                                                        {member.name}
                                                    </span>
                                                </span>
                                            </th>
                                            <td className={bodyCell}>
                                                {
                                                    strings.parent.roles[
                                                        roleLabelKey(member.role)
                                                    ]
                                                }
                                            </td>
                                            <td className={bodyCell}>
                                                <MemberColour memberId={memberId} />
                                            </td>
                                            <td className={bodyCell}>
                                                {member.requiresPin
                                                    ? h.code.has
                                                    : h.code.none}
                                            </td>
                                            <td className={bodyCell}>
                                                {member.isHere
                                                    ? h.presence.here
                                                    : h.presence.steppedBack}
                                            </td>
                                            <td className={bodyCell}>
                                                <span className='flex flex-wrap items-center gap-2'>
                                                    <MemberActions
                                                        member={member}
                                                        compact
                                                        rejoining={
                                                            rejoiningMemberId === memberId
                                                        }
                                                        rejoinDisabled={
                                                            rejoiningMemberId !==
                                                                undefined &&
                                                            rejoiningMemberId !== memberId
                                                        }
                                                        onChangeCode={onChangeCode}
                                                        onChangeRole={onChangeRole}
                                                        onStepBack={onStepBack}
                                                        onRejoin={onRejoin}
                                                    />
                                                </span>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                </Card>
            )}

            {problems.length > 0 && (
                <div role='alert' className='flex flex-col gap-1'>
                    {problems.map((problem) => (
                        <p
                            key={problem}
                            className='text-home-body font-medium text-home-overdue-ink'
                        >
                            {problem}
                        </p>
                    ))}
                </div>
            )}

            <p className={helperText}>{h.administratorNote}</p>

            {/*
             * Beside the members table, because a period is the other thing this screen is for: who
             * lives here, and what sort of days the house is having. It owns its own query and its
             * own commands — see `PeriodsPanel` — so nothing about periods has to be threaded
             * through this file or `HouseholdPage`.
             *
             * ⚠ **This screen is administrator-only and the commands are not, so an ordinary parent
             * currently has no way in.** `AppShell` gates `/parent/household` on `administrator`,
             * while `Declare` and `Withdraw` both carry `[Roles(Parent, Administrator)]` and
             * `PERIODS.md` names a parent as somebody who may announce one. So the rule works, the
             * server would accept the call, and in a household whose second adult is a Parent rather
             * than an Administrator nobody but one person can type in the påske dates.
             *
             * Two ways to close it and both are the owner's call, not a diff to make quietly:
             * relax this route to `parent` — it is the members table that wants administrator, not
             * the periods — or mount this panel a second time on a `parent` screen. Until then the
             * gap is here, in the file where somebody looking for it would stand.
             */}
            <PeriodsPanel />
        </div>
    );
};
