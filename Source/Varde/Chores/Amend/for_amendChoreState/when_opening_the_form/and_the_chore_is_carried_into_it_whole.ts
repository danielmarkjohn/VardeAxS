import { describe, expect, it } from 'vitest';

import { unsetMemberId } from '../../../Catalog/choresPageState';
import { amendableTerms } from '../../amendChoreState';
import { aChoreOnTheBoard } from '../given/a_chore_on_the_board';

describe('when opening the form and the chore is carried into it whole', () => {
    const emily = '6f4b9d8a-1c2e-4f30-9a5b-7c8d9e0f1a2b';

    /*
     * ⚠ The spec that stops the form eating terms nobody touched.
     *
     * `Chores/Amend` replaces all seven terms at once, so every field the form fails to open holding
     * is a field that gets wiped by a parent who came back to change one number. The wipe is a
     * perfectly valid command, so nothing on the server would refuse it and no other spec here would
     * notice. Every term is asserted individually rather than by comparing objects, so a failure
     * names the field that was lost.
     */
    const chore = aChoreOnTheBoard();
    const opening = amendableTerms(chore, emily);

    it('should open holding what the chore is called', () => {
        expect(opening.title).toBe('Vaske bilen');
    });

    it('should open holding the level it unlocks at', () => {
        expect(opening.unlocksAt).toBe(10);
    });

    it('should open holding what it pays', () => {
        expect(opening.reward).toBe(15);
    });

    it('should open holding what it gives in experience', () => {
        expect(opening.experience).toBe(35);
    });

    it('should open holding the days it is expected on', () => {
        expect(opening.schedule).toBe(65);
    });

    it('should open holding who it is assigned to', () => {
        expect(opening.assignedTo).toBe(emily);
    });

    it('should open holding whether the household needs it done once or once each', () => {
        expect(opening.isSharedWork).toBe(true);
    });

    /*
     * The assignee has to arrive as a string. The select matches an option by value, a `Guid` is an
     * object, and an object equals no string — so the box would read "Anyone" while the chore was
     * assigned to somebody, and saving would then genuinely unassign them.
     */
    it('should carry the assignee as something a select can match', () => {
        expect(typeof opening.assignedTo).toBe('string');
    });

    it('should read an unassigned chore as open to anyone', () => {
        expect(amendableTerms(chore, undefined).assignedTo).toBe(unsetMemberId);
        expect(amendableTerms(chore, '').assignedTo).toBe(unsetMemberId);
    });
});
