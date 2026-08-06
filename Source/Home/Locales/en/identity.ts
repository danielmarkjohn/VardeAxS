const identity = {
    pin: {
        label: 'Enter your PIN',
        /** Announced live as digits go in — the dots alone say nothing to a screen reader. */
        progress: '{entered} of {length} digits entered',
        pickSomeoneElse: 'Pick someone else',
        deleteLastDigit: 'Delete the last digit',
    },

    /**
     * The sign-in screen. It is the first thing anyone sees and the only screen a child reaches
     * before she is authenticated, so it has to work on recognition alone.
     */
    picker: {
        title: 'Who is it?',
        /** The one instruction on the screen. Four words, nothing to parse. */
        hint: 'Tap your own face',
        loading: 'Finding everyone…',
        empty: 'Nobody lives here yet',
        /** Accessible name for a member tile — the picture and the name are the visible signals. */
        chooseMember: 'Sign in as {name}',
    },

    signIn: {
        /**
         * Fallbacks only. The server sends its own localized message for both of the first two;
         * these are what gets shown when the response carried none, or never arrived at all.
         */
        wrongPin: 'That PIN did not match.',
        lockedOut: 'Too many tries. Wait a little.',
        unavailable: 'Cannot reach the house server.',
    },

    /**
     * The explicit way out, on the child's own board.
     *
     * "I am done" rather than "Sign out": a seven-year-old is finishing her chores, not ending a
     * session — and an idle timeout must never be the only way to hand the tablet to a brother.
     */
    signOut: 'I am done',
} as const;

export default identity;
