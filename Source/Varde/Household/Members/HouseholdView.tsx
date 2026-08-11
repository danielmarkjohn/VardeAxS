import {
    Avatar,
    Button,
    Card,
    EmptyState,
    PageHeader,
    Toolbar,
    cn,
    helperText,
    memberColorClasses,
    memberColorLabels,
    resolveMemberColor,
} from 'Components';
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
    /** Opens the add-member form. */
    onAddMember: () => void;
    /** Opens the sign-in code sheet for one member. */
    onChangeCode: (member: Member) => void;
}

const headerCell = 'px-4 py-3 text-left text-home-caption font-bold uppercase tracking-[0.07em] text-home-text-tertiary whitespace-nowrap';
const bodyCell = 'px-4 py-3 align-middle text-home-body-s text-home-text-primary';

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
 * The action beside it is `Household/Members/SetPin`, which is administrator-only on the server and
 * on this screen. It had no caller at all until now: a code could be chosen when a member was created
 * and never changed or removed afterwards, so a child who outgrew tapping her picture and a parent
 * who wanted theirs changed both had nowhere to go.
 */
export const HouseholdView = ({
    members,
    isLoading,
    onAddMember,
    onChangeCode,
}: HouseholdViewProps) => {
    const h = strings.parent.household;
    const rows = orderedMembers(members);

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

            {rows.length > 0 && (
                <Card padding='none' className='overflow-hidden'>
                    <div className='overflow-x-auto'>
                        <table className='w-full border-collapse'>
                            <caption className='sr-only'>{h.subtitle}</caption>
                            <thead className='bg-home-subtle'>
                                <tr className='border-b border-home-border-default'>
                                    <th scope='col' className={headerCell}>{h.columns.member}</th>
                                    <th scope='col' className={headerCell}>{h.columns.role}</th>
                                    <th scope='col' className={headerCell}>{h.columns.colour}</th>
                                    <th scope='col' className={headerCell}>
                                        {h.columns.signInCode}
                                    </th>
                                </tr>
                            </thead>
                            <tbody className='divide-y divide-home-border-subtle'>
                                {rows.map(member => {
                                    const memberId = String(member.id);
                                    const colour = resolveMemberColor(undefined, memberId);

                                    return (
                                        <tr key={memberId}>
                                            <th scope='row' className={cn(bodyCell, 'text-left')}>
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
                                                {strings.parent.roles[roleLabelKey(member.role)]}
                                            </td>
                                            <td className={bodyCell}>
                                                {/*
                                                 * The swatch is decoration; the word beside it is the
                                                 * information. Colour is never the only signal — see
                                                 * UX.md §5.4.
                                                 */}
                                                <span className='flex items-center gap-2'>
                                                    <span
                                                        aria-hidden='true'
                                                        className={cn(
                                                            'inline-block size-4 rounded-home-pill',
                                                            memberColorClasses[colour].fill
                                                        )}
                                                    />
                                                    {memberColorLabels[colour]}
                                                </span>
                                            </td>
                                            <td className={bodyCell}>
                                                <span className='flex flex-wrap items-center gap-3'>
                                                    <span className='text-home-text-secondary'>
                                                        {member.requiresPin
                                                            ? h.code.has
                                                            : h.code.none}
                                                    </span>
                                                    <Button
                                                        variant='ghost'
                                                        size='sm'
                                                        iconLeft='lock'
                                                        aria-label={format(h.code.changeFor, {
                                                            name: member.name,
                                                        })}
                                                        onClick={() => onChangeCode(member)}
                                                    >
                                                        {h.code.change}
                                                    </Button>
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
