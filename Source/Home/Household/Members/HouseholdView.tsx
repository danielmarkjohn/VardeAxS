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
}

const headerCell = 'px-4 py-3 text-left text-home-caption font-bold uppercase tracking-[0.07em] text-home-text-tertiary whitespace-nowrap';
const bodyCell = 'px-4 py-3 align-middle text-home-body-s text-home-text-primary';

/**
 * Household administration.
 *
 * The only surface in HomeApp allowed to be a table, and the only one an administrator opens on a
 * desktop — this is the setup loop that runs perhaps four times a year (UX.md §2.3).
 *
 * Note what is NOT here: no PIN column and no "change PIN" action. `MemberCredential` deliberately
 * has no query method, which is the entire mechanism keeping the PIN verifier off the wire, and
 * there is no command to reset one yet. A row of dots with a button that does nothing would be
 * worse than a column that is honestly absent.
 */
export const HouseholdView = ({ members, isLoading, onAddMember }: HouseholdViewProps) => {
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
                                </tr>
                            </thead>
                            <tbody className='divide-y divide-home-border-subtle'>
                                {rows.map(member => {
                                    const memberId = member.id.toString();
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
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                </Card>
            )}

            <p className={helperText}>{h.administratorNote}</p>
        </div>
    );
};
