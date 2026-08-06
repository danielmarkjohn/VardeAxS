const progression = {
    level: 'Nivå {level}',

    levelCaption: 'Nivå',

    xpBar: {
        atMaxLevel: 'Nivå {level}, det høyeste nivået',
        towardsNextLevel: '{percent} % av veien til nivå {level}',
        topLevel: 'Toppnivå!',
        xpToNextLevel: '{xp} xp til nivå {level}',
    },

    streak: {
        /** «{days} på rad» leses riktig både på én og på sju — ingen flertallsregler trengs. */
        days: '{days} på rad',
        none: 'Ingen rekke ennå',
    },

    /**
     * Framgangsskjermen — det ene stedet i appen hvor tallene får være store.
     *
     * Legg merke til hva som ikke står her: ingenting som sammenligner søsken. Et hjem er ikke en
     * konkurranse, og den som alltid kom sist ville sluttet å spille.
     */
    profile: {
        title: 'Framgangen min',
        streak: 'Rekke',
        /** «Venter på deg», aldri «saldo». Pengene er tjent i appen, men gitt av en voksen. */
        waiting: 'Venter',
        earned: 'Tjent til nå',
        handedOver: 'Utbetalt',
        doneToday: 'Gjort i dag',
        nothingToday: 'Ingenting gjort i dag ennå',
    },
} as const;

export default progression;
