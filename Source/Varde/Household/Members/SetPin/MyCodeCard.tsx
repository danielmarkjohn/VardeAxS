import { useState } from 'react';

import { Button, Card, helperText } from 'Components';
import strings from 'Strings';

import { useSignedInMember } from '../../../Identity/IdentityContext';
import { SetPinSheet } from './SetPinSheet';

/**
 * The member's own way to change her own sign-in code.
 *
 * ── Why this exists at all ───────────────────────────────────────────────────────────────────────
 *
 * ⚠ `SetPin` was `[Roles(Administrator)]` and the only screen offering it was the household table on
 * `/parent/household`, which is administrator-only. So the answer to *"my sister has watched me type
 * my code"* was **find an administrator**, and that makes the credential's own purpose
 * unserviceable: the PIN exists so a sibling cannot claim someone else's chores, which is the threat
 * that actually occurs in a family. A code you cannot change is not that.
 *
 * The command is open to every member now, with `session.Is(command.MemberId) || session.IsParent`
 * in `SetPinValidator`. This card is the half of that ruling a person can reach.
 *
 * ── Why it is on `/progress` ─────────────────────────────────────────────────────────────────────
 *
 * Beside `MemberPreferencesCard`, for the same reason that card is there: `/progress` is the one
 * screen in this app that is unambiguously *hers*, it is mounted in `App.tsx` rather than in either
 * shell, and every signed-in member reaches it by tapping her own face on the board. The household
 * table stays where it is and keeps doing what it does — an administrator setting somebody else's
 * code — because *who lives here* is a different act from *what my code is*.
 *
 * ── What it does not do ──────────────────────────────────────────────────────────────────────────
 *
 * It does not report whether she has a code today. `MemberCredential` has no query method, and that
 * absence is the whole mechanism keeping the verifier off the wire — so there is nothing to read,
 * and adding a query to find out would publish the model that must not be published. Both answers
 * lead to the same button anyway.
 *
 * It also decides nothing about who may change what. A parent tapping this on her own screen and
 * removing her own code is refused by the server with `SetPin_ParentMustHaveAPin`, already in the
 * household's language, and the sheet renders that sentence untouched. A rule copied into the
 * browser is a second rule that can disagree, and only one of the two speaks Norwegian.
 */
export const MyCodeCard = () => {
    const member = useSignedInMember();
    const [changing, setChanging] = useState(false);

    const copy = strings.progression.profile.code;

    return (
        /* Heading outside the card, matching `MemberPreferencesView` directly above it — the two
           sit in the same column and a section that framed itself differently would read as
           belonging to something else. */
        <section className='flex flex-col gap-3'>
            <h2 className='text-home-title-s font-bold text-home-text-primary'>{copy.title}</h2>

            <Card padding='md' className='flex flex-col gap-3'>
                <p className={helperText}>{copy.description}</p>

                {/* `child`, because the person tapping this is the seven-year-old whose code it
                    is — the size is a functional requirement rather than a bigger `md`. */}
                <Button
                    variant='secondary'
                    size='child'
                    block
                    iconLeft='lock'
                    onClick={() => setChanging(true)}
                >
                    {copy.change}
                </Button>
            </Card>

            {/* `member` is what opens it, so the id is handed over only while it is open — the same
                shape `HouseholdPage` uses, where the row being changed is the open state. */}
            <SetPinSheet
                member={changing ? { id: member.memberId, name: member.name } : undefined}
                copy={copy.sheet}
                onClose={() => setChanging(false)}
            />
        </section>
    );
};
