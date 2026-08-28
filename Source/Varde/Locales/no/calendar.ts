/*
 * Familiekalenderen.
 *
 * Skrevet i husets register, ikke foreldrenes — se den engelske kommentaren. Alle kalenderskjermene
 * ligger under `/house/*`, der en sjuåring er en fullverdig leser, så ingenting her skal låte som en
 * beskjed fra en voksen til et barn.
 *
 * De fire språkreglene fra NEURODIVERGENCE.md §3.1 gjelder linje for linje, i rekkefølge: beskriv
 * verden og ikke personen; fortellende og ikke bydende; referat og ikke dom; still aldri et spørsmål
 * der det eneste godtatte svaret er ja. Derfor er de tre overskriftene i dagsoversikten husets egne
 * spørsmål og ikke substantiv, og derfor sier en avlyst hendelse «Blir ikke noe av» og ingenting om
 * hvem som avlyste den.
 */
const calendar = {
    nav: {
        today: 'I dag',
        calendar: 'Kalender',
        upcoming: 'Framover',
        event: 'Hendelse',
    },

    agenda: {
        events: 'Hvor vi skal',
        meals: 'Hva vi spiser',
        tasks: 'Hva vi har sagt vi skal gjøre',
        nothing: 'Ingenting.',
        empty: 'Ingenting de nærmeste dagene.',
        emptyHint: 'Uka er åpen.',
        label: 'Hva som skjer',
        mine: 'Mitt',
        everyone: 'Hele huset',
        overdue: 'Skulle vært en tidligere dag',
    },

    week: {
        title: 'Uka',
        label: 'Familieuka',
        previous: 'Uka før',
        next: 'Uka etter',
        thisWeek: 'Denne uka',
        nothingOn: 'Ingenting',
        add: 'Sett opp noe',
        addOn: 'Sett opp noe — {weekday}',
        strip: {
            label: 'De sju dagene',
            day: '{weekday} — noe på',
            dayFree: '{weekday} — ingenting på',
        },
    },

    event: {
        when: 'Når',
        allDay: 'Hele dagen',
        timeRange: '{start}–{end}',
        from: 'Fra {time}',
        where: 'Hvor',
        notes: 'Noe mer',
        whose: 'Hvem sin',
        household: 'Hele huset',
        someone: 'Noen i huset',
        repeats: 'Kommer igjen',
        movedFrom: 'Flyttet fra {day}',
        moved: 'Hva som er flyttet',
        neverMoved: 'Denne har stått der hele tiden.',
        cancelled: 'Blir ikke noe av',
        cancelledHint: 'Den blir stående så dagen fortsatt henger sammen.',
        missing: 'Den finnes ikke her.',
        kind: {
            appointment: 'Time',
            school: 'Skole',
            activity: 'Aktivitet',
            birthday: 'Bursdag',
            holiday: 'Fri',
            trip: 'Tur',
            reminder: 'Påminnelse',
        },
    },

    /*
     * Bokmål skriver «tir. 11. aug» — punktum etter både forkortet ukedag og dagtall. Det er nettopp
     * derfor dette er en mal og ikke en formaterer: ordstillingen og tegnsettingen er språkets, og
     * den engelske linja skriver samme dag uten et eneste punktum.
     */
    day: {
        heading: '{weekday}. {day}. {month}',
    },

    repeat: {
        never: 'Bare én gang',
        everyWeek: 'Hver uke',
        everyOtherWeek: 'Annenhver uke',
        everyNWeeks: 'Hver {weeks}. uke',
        onDays: '{interval}, {days}',
        until: 'Til {day}',
        andUntil: '{repeat} · {until}',
    },

    schedule: {
        title: 'Sett det i kalenderen',
        eventTitle: 'Hva er det',
        titlePlaceholder: 'Svømming',
        kind: 'Hva slags ting',
        chooseKind: 'Velg én…',
        day: 'Hvilken dag',
        whose: 'Hvem sin er den',
        wholeHouse: 'Hele huset',
        mine: 'Min',
        startsAt: 'Starter',
        endsAt: 'Slutter',
        noTime: 'Ingen klokkeslett — hele dagen',
        where: 'Hvor',
        wherePlaceholder: 'Tannlegen',
        notes: 'Noe mer',
        repeat: 'Kommer den igjen',
        repeatDays: 'Hvilke dager',
        until: 'Til',
        save: 'Sett den opp',
        saving: 'Setter den opp',
        refused: 'Den kom ikke opp. Prøv igjen.',
    },

    cancel: {
        title: 'Det blir ikke noe av',
        confirm: 'Den går ut av kalenderen og blir stående i loggen.',
        hint: 'Skal den opp igjen, må den skrives inn på nytt.',
        save: 'Ta den ut',
        refused: 'Den ble ikke tatt ut. Prøv igjen.',
    },

    move: {
        open: 'Den er på en annen dag',
        title: 'Når er den nå',
        hint: 'Den beholder navnet, stedet og hvem sin den er.',
        day: 'Hvilken dag',
        startsAt: 'Starter',
        endsAt: 'Slutter',
        noTime: 'Ingen klokkeslett — hele dagen',
        unchanged: 'Den står fortsatt på samme dag, til samme tid.',
        save: 'Flytt den',
        saving: 'Flytter den',
        refused: 'Den ble ikke flyttet. Prøv igjen.',
    },

    recur: {
        open: 'Endre når den kommer igjen',
        start: 'La den komme igjen',
        title: 'Når kommer den igjen',
        hint: 'Dette setter hele mønsteret på én gang.',
        offHint: 'Den blir stående på sin egen dag.',
        repeat: 'Kommer den igjen',
        repeatDays: 'Hvilke dager',
        until: 'Til',
        unchanged: 'Den kommer allerede igjen slik.',
        save: 'Lagre det',
        saving: 'Lagrer det',
        refused: 'Mønsteret ble ikke endret. Prøv igjen.',
    },

    upcoming: {
        title: 'Snart',
        empty: 'Ingenting på vei.',
        inDays: 'Om {days} dager',
        tomorrow: 'I morgen',
    },

    // «I morgen» — skjermen for én dag, lest ved leggetid. Alt her forteller hvordan dagen ser ut;
    // ingenting her ber noen om noe. Se den engelske kommentaren for hele resonnementet.
    tomorrow: {
        nav: 'I morgen',
        title: 'I morgen',
        // Husholdningens egne spørsmål, ikke substantiver — samme valg som agendaen.
        events: 'Hvor vi skal være',
        meals: 'Hva vi skal spise',
        empty: 'I morgen er en helt vanlig dag.',
        // En setning om dagen, aldri en oppfordring om å fylle den.
        emptyHint: 'Det står ingenting oppført.',
        // {name} er familiens eget ord — «Påske», «Hytta» — aldri hvilken slags periode det er.
        period: 'I morgen er det {name}.',
        label: 'Dette skjer i morgen',
    },
} as const;

export default calendar;
