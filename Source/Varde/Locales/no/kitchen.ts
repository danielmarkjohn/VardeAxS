/*
 * Kjøkkenet — hva huset spiser, og hvem som planlegger det.
 *
 * «Hva er det til middag?» er spørsmålet modulen finnes for, og det må kunne besvares av den som
 * står ved nettbrettet. Derfor er `/house/meals` skrevet for hvem som helst, mens planleggeren på
 * `/parent/kitchen` får være tettere.
 *
 * ⚠ Ingen setning i denne fila henvender seg til noen. «Dere har ikke spist hvit fisk denne uka» er
 * en kommentar om familien; «Hvit fisk: sist for fire uker siden» er en opplysning om hva som står
 * i boka. Samme informasjon, ingen mottaker, ingen underforstått burde.
 */
const kitchen = {
    nav: {
        meals: 'Måltider',
        usually: 'Vi pleier',
        planner: 'Middagsplan',
    },

    tonight: {
        heading: 'I kveld: noe som lager seg selv',
        tapToPlan: 'Trykk på en for å sette den på i kveld.',
        loading: 'Henter kjøkkenboka',
        bookEmpty: 'Ingen middager i kjøkkenboka ennå.',
        nothingTagged: 'Ingenting i kjøkkenboka er merket som noe som lager seg selv ennå.',
        since: {
            never: 'Aldri skrevet opp',
            plentyOfLately: 'På bordet denne uka',
            oneWeek: 'Sist for en uke siden',
            weeks: 'Sist for {weeks} uker siden',
        },
        planItLabel: 'Sett {name} på i kveld',
        planned: '{name} står på i kveld.',
        failed: 'Det kom ikke på kalenderen.',
    },

    week: {
        title: 'Denne uka',
        range: '{from} – {to}',
        planned: 'Planlagt',
        made: 'Vi hadde',
        previous: 'Uka før',
        next: 'Uka etter',
        thisWeek: 'Denne uka',
        today: 'I dag',
        nothingPlanned: 'Ingenting planlagt',
        nothingMade: 'Ingenting skrevet opp',
        loading: 'Henter uka',
        noWeekYet: 'Ingen uke å vise ennå',
        strip: {
            label: 'De sju dagene',
            day: '{weekday} — noe på',
            dayFree: '{weekday} — ingenting på',
        },
    },

    balance: {
        heading: 'Det som står i boka',
        notStartedYet: 'Ti beskrevne middager skal til før noe merkes. Så langt: {count}.',
        nothingToNotice: 'Ingenting skiller seg ut denne uka.',
        line: '{subject}: {fact}',
        subject: {
            whiteFish: 'Hvit fisk',
            oilyFish: 'Fet fisk',
            meat: 'Kjøtt',
            vegetarian: 'Kjøttfritt',
        },
        fact: {
            plentyOfLately: '{count} av de sju siste middagene.',
            noneYetThisWeek: 'ikke ennå denne uka.',
            notForAWhile: 'sist for {weeks} uker siden.',
        },
    },

    dish: {
        name: 'Hva vi kaller det',
        ingredients: 'Hva som er i det',
        noIngredients: 'Ingenting skrevet ned',
        notSaid: 'Ikke sagt',
        kindLabel: 'Hva slags ting det er',
        kind: {
            dinner: 'Middag',
            baking: 'Baking',
            drink: 'Drikke',
            procedure: 'Framgangsmåte, ikke en tallerken',
        },
        effortLabel: 'Hvor mye arbeid',
        effort: {
            quickFix: 'Kjapt',
            ordinary: 'Vanlig',
            aheadOfTime: 'Må startes tidlig',
            project: 'Et prosjekt',
        },
        attentionLabel: 'Krever noen til stede',
        attention: {
            handsOn: 'Må passes på',
            makesItself: 'Lager seg selv',
        },
        dietLabel: 'Hva det er uten',
        diet: {
            vegetarian: 'Vegetarisk',
            vegan: 'Vegansk',
        },
        occasionLabel: 'Når det passer',
        occasion: {
            everyday: 'Hverdag',
            weekend: 'Helg',
            guests: 'Gjester',
            christmas: 'Jul',
            easter: 'Påske',
            seventeenthOfMay: '17. mai',
            birthday: 'Bursdag',
        },
        mainIngredientLabel: 'Hva det er bygd på',
        mainIngredient: {
            whiteFish: 'Hvit fisk',
            oilyFish: 'Fet fisk',
            shellfish: 'Skalldyr',
            chicken: 'Kylling',
            beef: 'Storfe',
            pork: 'Svin',
            lamb: 'Lam',
            game: 'Vilt',
        },
    },

    register: {
        title: 'Skriv det inn i kjøkkenboka',
        retagTitle: 'Endre merkelappene',
        open: 'Legg til en rett',
        suggested: 'Foreslått — fjern haken på det som ikke stemmer',
        save: 'Legg den inn',
        saveTags: 'Lagre merkelappene',
        cancel: 'Ikke nå',
        failed: 'Det ble ikke lagret.',
    },

    plan: {
        add: 'Planlegg noe',
        move: 'Flytt den',
        clear: 'Ta den av',
        chooseDay: 'Hvilken dag',
        chooseDish: 'Hvilken rett',
        entryTitle: 'Planlagt: {name}',
        failed: 'Det kom ikke på kalenderen.',
        moveFailed: 'Den ble ikke flyttet.',
        clearFailed: 'Den ble ikke tatt av.',
    },

    make: {
        writeUp: 'Skriv opp hva vi hadde',
        chooseDish: 'Hva hadde vi',
        save: 'Skriv det opp',
        failed: 'Det ble ikke skrevet opp.',
    },

    planner: {
        title: 'Middagsplan',
        subtitle: 'Uka, og kjøkkenboka bak den',
        weekHeading: 'Uka',
        registryHeading: 'Kjøkkenboka',
        registryEmpty: 'Ingen retter skrevet ned ennå',
        openDish: 'Åpne {name}',
        dishTitle: '{name}',
        fixed: 'Satt da den ble skrevet ned',
        retag: 'Endre merkelappene',
        close: 'Lukk',
        loading: 'Henter kjøkkenboka',
    },

    usually: {
        heading: 'Det vi pleier å ha',
        atThisTimeOfYear: 'På denne tida, andre år',
        notForALongTime: 'Ikke på lenge',
        mostOften: 'Det vi har oftest',
        forOccasion: 'Det vi pleier å ha — {occasion}',
        chooseOccasion: 'Annen anledning',
        chooseOccasionLabel: 'Velg en annen anledning. Viser {occasion}.',
        whichOccasion: 'Hvilken anledning',
        severalOccasions: 'Kryss av for flere for å spørre om dem samtidig.',
        showOccasion: 'Vis disse',
        neverMade: 'Aldri skrevet opp',
        lastMade: 'Sist for {weeks} uker siden',
        lastMadeThisWeek: 'Sist denne uka',
        timesMade: '{count} ganger',
        onceMade: 'Én gang',
        nothingYet: 'Ingenting her ennå',
    },
} as const;

export default kitchen;
