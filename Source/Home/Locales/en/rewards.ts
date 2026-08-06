const rewards = {
    /**
     * ⚠ Like `chores.kind`, the reward kinds keep their Norwegian names in BOTH trees — the
     * household says *penger*, *opplevelse* and *sparemål*, and the backend's own validator message
     * ("Say whether this is penger, en opplevelse or et sparemål") already speaks that way. The
     * `gloss` is what carries the meaning to an English reader.
     */
    kind: {
        cash: {
            name: 'Penger',
            gloss: 'coins in your hand — worth whatever you have earned so far, so it has no price',
        },
        experience: {
            name: 'Opplevelse',
            gloss: 'something to do together, like film night or choosing what is for dinner',
        },
        savingsGoal: {
            name: 'Sparemål',
            gloss: 'a named thing you are saving up for, usually over several weeks',
        },
    },
} as const;

export default rewards;
