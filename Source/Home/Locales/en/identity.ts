const identity = {
    pin: {
        label: 'Enter your PIN',
        /** Announced live as digits go in — the dots alone say nothing to a screen reader. */
        progress: '{entered} of {length} digits entered',
        pickSomeoneElse: 'Pick someone else',
        deleteLastDigit: 'Delete the last digit',
    },
} as const;

export default identity;
