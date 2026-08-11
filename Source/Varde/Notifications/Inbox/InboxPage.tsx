import { useCallback, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { useLocale } from 'Locales/useLocale';
import strings from 'Strings';

import { commandProblemsOrFallback } from '../../commandProblems';
import { inboxSettingsPath } from '../../houseShellState';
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

    // `PerformQuery` is a fresh closure on every render, so a callback that closed over it would be
    // rebuilt on every render too. The ref keeps the callbacks below stable while always calling the
    // current one.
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
                    await refreshRef.current();
                    return;
                }
            }

            setClearingKey(undefined);
            await refreshRef.current();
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

        await refreshRef.current();
    }, [markAllRead, member.memberId]);

    return (
        <InboxView
            digest={result.data}
            locale={locale}
            isLoading={result.isPerforming}
            clearingKey={clearingKey}
            isClearingAll={isClearingAll}
            problems={problems}
            onClearGroup={group => void clearGroup(group)}
            onClearAll={() => void clearEverything()}
            onOpenSettings={() => navigate(inboxSettingsPath)}
        />
    );
};
