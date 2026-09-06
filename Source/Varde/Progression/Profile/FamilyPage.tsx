import { useCallback, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Avatar, Button, Card, NoAnswerNotice, NoAnswerScreen } from 'Components';
import { useSurfaceMode } from 'DesignSystem';
import strings, { format } from 'Strings';

import { parentPathToHelping } from '../../appShellState';
import { AllMembers, type Member } from '../../Household/Members/Listing/Listing';
import {
    queryDataToShow,
    retainQueryAnswer,
    type RetainedQueryAnswer,
} from '../../queryAnswerState';
import { useQueryReach } from '../../useQueryReach';
import { LedgerSheet } from '../../Rewards/Ledger/LedgerSheet';
import { Everyone, type MemberProfile } from './Profile';
import { FamilyView } from './FamilyView';
import { profilesForPresentMembers, retainedMembers } from './familyPageState';

type LedgerPerson = Pick<MemberProfile, 'memberId' | 'name'>;

const isRoster = (): boolean => true;

/**
 * The household overview container.
 *
 * `Everyone` is a snapshot query — level, streak and balance are computed from stored totals at
 * query time rather than projected — so this screen shows the standing as of the moment it opened.
 * That is the honest reading for a parent glancing at it, and it is why there is no live refresh
 * loop here: a household overview that ticks upward while being read invites watching it.
 *
 * The order comes from the server (role, then name) and is passed through untouched. See
 * `familyPageState.ts` — this screen is not a leaderboard.
 *
 * ⚠ **The one navigation it owns goes to a member's helping board**, which is the second admitted
 * caller of `Chores/Decline` and `Chores/Complete`. `parentPathToHelping` is absolute for the reason
 * every path out of a shell is: a relative target here would resolve against `/parent/family` and
 * match nothing.
 */
export const FamilyPage = () => {
    const { surface } = useSurfaceMode();
    const [result, refresh] = Everyone.use();
    const [household] = AllMembers.use();
    const navigate = useNavigate();
    const [attempt, setAttempt] = useState(0);
    const [isRetrying, setIsRetrying] = useState(false);
    const [ledgerFor, setLedgerFor] = useState<LedgerPerson | undefined>(undefined);
    const lastProfiles = useRef(result.data);
    const lastHousehold = useRef<RetainedQueryAnswer<Member[]> | undefined>(undefined);

    if (result.isReady && result.isSuccess) {
        lastProfiles.current = result.data;
    }

    const householdKey = 'family-household';
    lastHousehold.current = retainQueryAnswer(
        household,
        householdKey,
        lastHousehold.current,
        isRoster,
    );

    const profiles = result.isSuccess ? result.data : lastProfiles.current;
    const members = queryDataToShow(
        household,
        householdKey,
        lastHousehold.current,
        isRoster,
    );
    const activeProfiles = members
        ? profilesForPresentMembers(profiles, members)
        : profiles;
    const awayMembers = members ? retainedMembers(members) : [];
    const reach = useQueryReach(result.isPerforming || isRetrying, undefined, attempt);
    const failed = !isRetrying && result.isReady && !result.isSuccess;
    const unreachable = failed || reach === 'unreachable';
    const onTryAgain = useCallback(() => {
        setAttempt((previous) => previous + 1);
        setIsRetrying(true);
        void refresh().finally(() => setIsRetrying(false));
    }, [refresh]);

    const onHelp = useCallback(
        (profile: MemberProfile) =>
            navigate(parentPathToHelping(profile.memberId.toString())),
        [navigate],
    );

    if (unreachable && activeProfiles.length === 0) {
        return <NoAnswerScreen surface={surface} onTryAgain={onTryAgain} />;
    }

    return (
        <>
            {unreachable && <NoAnswerNotice stale onTryAgain={onTryAgain} />}
            <FamilyView
                profiles={activeProfiles}
                isLoading={reach === 'waiting'}
                onHelp={onHelp}
                onLedger={(profile) => setLedgerFor(profile)}
            />

            {awayMembers.length > 0 && (
                <section className='flex flex-col gap-3'>
                    <div className='flex flex-col gap-1'>
                        <h2 className='text-home-title-s font-bold text-home-text-primary'>
                            {strings.parent.family.retainedHistory.title}
                        </h2>
                        <p className='text-home-body-s text-home-text-secondary'>
                            {strings.parent.family.retainedHistory.description}
                        </p>
                    </div>
                    <div className='grid gap-3 sm:grid-cols-2'>
                        {awayMembers.map((away) => (
                            <Card
                                key={away.id.toString()}
                                padding='sm'
                                className='flex items-center justify-between gap-3'
                            >
                                <div className='flex min-w-0 items-center gap-3'>
                                    <Avatar
                                        name={away.name}
                                        avatar={away.avatar}
                                        seed={away.id.toString()}
                                        size='sm'
                                    />
                                    <span className='truncate text-home-body font-semibold text-home-text-primary'>
                                        {away.name}
                                    </span>
                                </div>
                                <Button
                                    variant='secondary'
                                    size='sm'
                                    iconLeft='coin'
                                    aria-label={format(strings.rewards.ledger.openFor, {
                                        name: away.name,
                                    })}
                                    onClick={() =>
                                        setLedgerFor({
                                            memberId: away.id,
                                            name: away.name,
                                        })
                                    }
                                >
                                    {strings.rewards.ledger.open}
                                </Button>
                            </Card>
                        ))}
                    </div>
                </section>
            )}

            {ledgerFor && (
                <LedgerSheet
                    open
                    memberId={ledgerFor.memberId}
                    name={ledgerFor.name}
                    onClose={() => setLedgerFor(undefined)}
                />
            )}
        </>
    );
};
