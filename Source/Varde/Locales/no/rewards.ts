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

    /**
     * Det hun kan bruke pengene på — skjermen som gir pengene mening.
     *
     * Tre grupper, i denne rekkefølgen: det hun kan få nå, det hun sparer til, og det et nivå
     * eller to til ville åpnet. Den siste gruppa er hele poenget med nivåstigen, så den tegnes som
     * en invitasjon og aldri som en vegg.
     */
    showcase: {
        title: 'Premier',
        /** Står foran et `CoinAmount`, så tallet gjentas ikke med ord. */
        youHave: 'Du har',
        affordable: 'Dette kan du få nå',
        savingUpFor: 'Du sparer til',
        locked: 'Kommer snart',
        stillNeeded: '{amount} kr igjen',
        /**
         * Navnet skjermleseren leser opp for stolpen. «På vei» og ikke «spart», fordi stolpen
         * måler alt medlemmet noen gang har tjent opp mot prisen, ikke det som ligger igjen i
         * lomma — se merknadene på `ShowcaseEntry`.
         */
        earnedSoFar: '{percent} % på vei',
        /** Entall skrevet ut for hånd, så det aldri står «1 nivåer igjen». */
        oneLevelToGo: 'Ett nivå igjen',
        levelsToGo: '{levels} nivåer igjen',
        empty: 'Ingen premier ennå',
        emptyHint: 'En voksen legger dem inn.',
    },
} as const;

export default rewards;
