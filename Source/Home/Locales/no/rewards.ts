const rewards = {
    /** Navnene står uoversatt i begge trærne — se kommentaren i `en/rewards.ts`. */
    kind: {
        cash: {
            name: 'Penger',
            gloss: 'mynter i handa — verdt det du har tjent så langt, så den har ingen pris',
        },
        experience: {
            name: 'Opplevelse',
            gloss: 'noe dere gjør sammen, som filmkveld eller å velge middag',
        },
        savingsGoal: {
            name: 'Sparemål',
            gloss: 'noe du sparer til, som regel over flere uker',
        },
    },
} as const;

export default rewards;
