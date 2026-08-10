import { describe, expect, it } from 'vitest';

import {
    dueToSend,
    emptyTaskDraft,
    isReadyToSave,
    noteToSend,
    titleToSend,
} from '../../addTaskState';

describe('when deciding whether something can be written down and only the title was filled in', () => {
    const justATitle = { ...emptyTaskDraft, title: 'Ring rørleggeren' };

    it('should let it be saved with nobody named and no day chosen', () => {
        expect(isReadyToSave(justATitle)).toBe(true);
    });

    it('should refuse an empty sheet', () => {
        expect(isReadyToSave(emptyTaskDraft)).toBe(false);
    });

    it('should refuse a title that is only spaces', () => {
        expect(isReadyToSave({ ...emptyTaskDraft, title: '   ' })).toBe(false);
    });

    it('should not let a note or a date make up for a missing title', () => {
        expect(
            isReadyToSave({ ...emptyTaskDraft, note: 'Lekkasje under vasken', due: '2026-08-12' })
        ).toBe(false);
    });

    it('should send the title without the spaces around it', () => {
        expect(titleToSend({ ...emptyTaskDraft, title: '  Ring rørleggeren  ' })).toBe(
            'Ring rørleggeren'
        );
    });

    it('should leave an empty note off the payload rather than sending a blank one', () => {
        expect(noteToSend(justATitle)).toBeUndefined();
        expect(noteToSend({ ...justATitle, note: '   ' })).toBeUndefined();
        expect(noteToSend({ ...justATitle, note: ' Bestill dekkskift ' })).toBe(
            'Bestill dekkskift'
        );
    });

    it('should send a day only once a whole one has been typed', () => {
        expect(dueToSend(justATitle)).toBeUndefined();
        expect(dueToSend({ ...justATitle, due: '2026-08' })).toBeUndefined();
        expect(dueToSend({ ...justATitle, due: '2026-08-12' })).toBe('2026-08-12');
    });
});
