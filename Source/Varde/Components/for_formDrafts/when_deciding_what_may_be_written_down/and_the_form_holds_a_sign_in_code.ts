import { describe, expect, it } from 'vitest';

import { draftFromStore, isExcludedField, storableValues } from '../../formDrafts';

/*
 * ⚠ The PIN must never reach storage, from any form, by any route.
 *
 * `domain.md`: the code is hashed before it reaches the event store, because an event store keeps
 * every value forever. `localStorage` on the shared kitchen tablet is weaker than that, not
 * stronger, and the one threat the credential exists to stop — a sibling signing in as somebody
 * else — is exactly the person standing in front of that tablet.
 *
 * Two forms carry one: `AddMemberDialog`, which keeps a draft with the field excluded, and
 * `SetPinSheet`, which keeps no draft at all because the PIN is the only thing on it. The rule is
 * enforced globally rather than per form, because the per-form list is the thing somebody forgets.
 */
describe('when deciding what may be written down and the form holds a sign-in code', () => {
    it('should drop a pin no matter which form asked', () => {
        expect(storableValues({ name: 'Emily', pin: '1234' })).toEqual({ name: 'Emily' });
    });

    it('should drop it whatever case it is spelled in', () => {
        expect(storableValues({ Pin: '1234', PIN: '1234', pin: '1234' })).toEqual({});
    });

    it('should hold the rule without the form having to ask for it', () => {
        expect(isExcludedField('pin')).toBe(true);
        expect(isExcludedField('title')).toBe(false);
    });

    it('should honour a field a form excludes on its own account as well', () => {
        expect(storableValues({ title: 'Svømming', day: '2026-08-11' }, ['day'])).toEqual({
            title: 'Svømming',
        });
    });

    it('should drop a pin on the way OUT of storage too, not only on the way in', () => {
        // The way this rule gets broken is a build that wrote one before the rule existed, or a
        // hand-edited key. Enforcing it only on the write leaves that value reaching a field.
        const written = JSON.stringify({
            version: 1,
            form: 'household.addMember',
            memberId: 'a1f0c2e4-0000-4000-8000-000000000001',
            savedAt: 1_000,
            values: { name: 'Emily', pin: '1234' },
        });

        expect(
            draftFromStore(written, {
                form: 'household.addMember',
                memberId: 'a1f0c2e4-0000-4000-8000-000000000001',
                nowMs: 2_000,
            })
        ).toEqual({ name: 'Emily' });
    });
});
