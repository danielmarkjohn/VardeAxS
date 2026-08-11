import { describe, expect, it } from 'vitest';

import { stepsToSend } from '../../describeChoreState';

describe('when saving a description and the rows become what is sent', () => {
    it('should drop the empty row the form always offers', () => {
        // The server refuses a blank step and is right to — a blank line on a card reads as a step
        // somebody forgot to write. But the row the form offers is furniture, not a mistake a parent
        // made, so it must not be handed over and then relayed back as a refusal.
        expect(stepsToSend(['åpne luka', 'tøm maskina', ''])).toEqual(['åpne luka', 'tøm maskina']);
    });

    it('should drop a blank left in the middle', () => {
        expect(stepsToSend(['åpne luka', '   ', 'lukk luka'])).toEqual(['åpne luka', 'lukk luka']);
    });

    it('should trim what was typed', () => {
        expect(stepsToSend(['  åpne luka  '])).toEqual(['åpne luka']);
    });

    it('should send nothing at all for a chore with no steps', () => {
        // Zero steps is the normal case, and it has to reach the server as an empty list rather than
        // as one empty string — the whole list is replaced on every save.
        expect(stepsToSend([''])).toEqual([]);
    });

    it('should keep the order they were written in', () => {
        expect(stepsToSend(['tre', 'en', 'to'])).toEqual(['tre', 'en', 'to']);
    });
});
