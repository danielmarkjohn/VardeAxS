const progression = {
    level: 'Nivå {level}',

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
} as const;

export default progression;
