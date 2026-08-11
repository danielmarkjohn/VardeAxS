import { useCallback, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { useLocale } from 'Locales/useLocale';
import strings from 'Strings';

import { commandProblemsOrFallback } from '../../commandProblems';
import { inboxSettingsPath } from '../../houseShellState';
import { useQueryReach } from '../../useQueryReach';
import { useSignedInMember } from '../../Identity/IdentityContext';
import { MarkAllRead } from '../MarkAllRead/MarkAllRead';
import { MarkRead } from '../MarkRead/MarkRead';
import { ForMember as DigestForMember } from '../Digest/Digest';
import { InboxView } from './InboxView';
import { groupKey, noticeIdsIn, type DigestGroupLike } from './inboxState';

/**
 * What one member has been told and not yet dealt with.
 *
 * Mounted from `HouseShell` at `/house/inbox`, because being told what happened is not
 * administration — a child hearing that her chore was settled is the notification working.
 *
 * ── Why the digest and not the inbox ─────────────────────────────────────────────────────────────
 *
 * `NotificationDigest.ForMember` is composed from exactly the lines `MemberInbox.ForMember` returns
 * and adds the grouping by member, kind and day. Reading `MemberInbox` here instead and grouping in
 * the browser would put a second implementation of the anti-burnout rule in a second language, and
 * `NOTIFICATIONS.md` §4 is explicit that a UI rendering the ungrouped lines row by row throws the
 * mechanism away. One query answers both questions, so there is no second round trip either.
 *
 * ── Why every mutation is followed by a refetch ──────────────────────────────────────────────────
 *
 * The digest is a snapshot query — the composition happens at query time, so nothing pushes. Marking
 * something read has to ask again, and that refetch is deliberately the ONLY thing that removes a
 * card: nothing is hidden optimistically, because a group that vanishes and comes back is worse than
 * one that took half a second to go.
 *
 * ⚠ The unread badge on the Inbox pill is **not** this screen's. `HouseShell` draws it from
 * `CountForMember`, which is a separate query instance this page cannot reach — so the badge catches
 * up on the next navigation rather than the moment a group is cleared.
 */
export const InboxPage = () => {
    const member = useSignedInMember();
    const { locale } = useLocale();
    const navigate = useNavigate();

    const [result, refresh] = DigestForMember.use({ memberId: member.memberId });
    const [markRead] = MarkRead.use();
    const [markAllRead] = MarkAllRead.use();

    const [clearingKey, setClearingKey] = useState<string | undefined>(undefined);
    const [isClearingAll, setIsClearingAll] = useState(false);
    const [problems, setProblems] = useState<readonly string[]>([]);

    /*
     * ⚠ **Every refetch below passes `memberId` again, and calling it bare is a silent no-op.**
     *
     * `PerformQuery` hands its argument straight to `queryInstance.perform(args)` and remembers
     * nothing from the mount: `QueryFor.perform` falls back to `this.parameters`, which `useQuery`
     * never assigns. `ValidateRequestArguments` then finds `memberId` missing against
     * `NotificationDigest.ForMember`'s `requiredRequestParameters`, logs a console warning and
     * returns false — so the call resolves to the query's `{}` default **without issuing a request
     * at all**.
     *
     * The consequence here is worse than a stale screen, because the digest is the only thing that
     * removes a card: a cleared group would have come back as an empty digest rather than as one
     * group fewer, over a `MarkRead` the server had already accepted.
     *
     * Confirmed in a browser on the sibling screen — flipping a preference switch produced the POST
     * and no GET after it — rather than reasoned about. The rule is narrow: a query **with required
     * parameters** must be given them on every refetch. A parameterless one, like
     * `Periods.Register.Current`, is correct called bare.
     *
     * The ref itself is the older reason: `PerformQuery` is a fresh closure on every render, so a
     * callback closing over it would be rebuilt every render. The ref keeps these stable while
     * always calling the current one.
     */
    const refreshRef = useRef(refresh);
    refreshRef.current = refresh;

    const clearGroup = useCallback(
        async (group: DigestGroupLike) => {
            setClearingKey(groupKey(group));
            setProblems([]);

            markRead.memberId = member.memberId;

            // Sequentially, and on purpose: `MarkRead.use()` hands back ONE command instance whose
            // properties are mutable, so firing several at once would have them overwrite each
            // other's `notificationId` before any of them serialized. A group is a handful of lines
            // at household scale, not a batch.
            for (const notificationId of noticeIdsIn(group)) {
                markRead.notificationId = notificationId;

                const commandResult = await markRead.execute();
                if (!commandResult.isSuccess) {
                    setClearingKey(undefined);
                    setProblems(
                        commandProblemsOrFallback(
                            commandResult.validationResults.map(validation => validation.message),
                            commandResult.exceptionMessages,
                            strings.notifications.inbox.failed
                        )
                    );
                    await refreshRef.current({ memberId: member.memberId });
                    return;
                }
            }

            setClearingKey(undefined);
            await refreshRef.current({ memberId: member.memberId });
        },
        [markRead, member.memberId]
    );

    const clearEverything = useCallback(async () => {
        setIsClearingAll(true);
        setProblems([]);

        markAllRead.memberId = member.memberId;

        const commandResult = await markAllRead.execute();
        setIsClearingAll(false);

        if (!commandResult.isSuccess) {
            setProblems(
                commandProblemsOrFallback(
                    commandResult.validationResults.map(validation => validation.message),
                    commandResult.exceptionMessages,
                    strings.notifications.inbox.failed
                )
            );
        }

        await refreshRef.current({ memberId: member.memberId });
    }, [markAllRead, member.memberId]);

    /*
     * ⚠ The empty inbox on this screen **celebrates** — a tick, a `tone='celebrate'`, «Alt er lest».
     * That is the right thing to draw for a member who has read everything and exactly the wrong
     * thing to draw for a member whose digest never arrived, and the two are the same value:
     * `NotificationDigest.ForMember` defaults to an empty digest, so an outage and an emptied inbox
     * are indistinguishable. The existing `isLoading` guard holds it back — but only because
     * `isPerforming` never goes false on that path, which is the defect propping up the guard rather
     * than the guard working. `hasNoAnswer` is what makes the suppression deliberate, and it is also
     * the only thing that ends the «Ser etter …» underneath it.
     */
    const reach = useQueryReach(result.isPerforming, undefined, member.memberId.toString());

    return (
        <InboxView
            digest={result.data}
            locale={locale}
            isLoading={result.isPerforming}
            hasNoAnswer={reach === 'unreachable'}
            // ⚠ `memberId` again, never bare — see the note on `refreshRef` above. A bare refetch
            // resolves to the query's `{}` default without issuing a request, so the recovery
            // control would clear the notice while fetching nothing.
            onTryAgain={() => void refreshRef.current({ memberId: member.memberId })}
            clearingKey={clearingKey}
            isClearingAll={isClearingAll}
            problems={problems}
            onClearGroup={group => void clearGroup(group)}
            onClearAll={() => void clearEverything()}
            onOpenSettings={() => navigate(inboxSettingsPath)}
        />
    );
};
