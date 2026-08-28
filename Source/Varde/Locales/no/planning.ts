/*
 * Lister og husoppgaver.
 *
 * De to halvdelene bor i hver sin skjermflate, og ordene sier det: en handleliste er noe familien
 * holder sammen på `/house/lists`, mens en husoppgave er arbeid en forelder deler ut, så tavla for
 * dem ligger på `/parent/tasks`.
 *
 * ⚠ Ingenting her teller hvem som gjorde hva. `ItemTicked` bærer bare linje-id-en og
 * `TaskCompleted` bærer ingenting i det hele tatt, så det finnes ingen «huket av av», ingen avatar
 * på en ferdig linje og ingen sum per person å skrive en nøkkel for. Tall på husarbeid mellom to
 * voksne som bor sammen havner i en krangel — se `HOUSEHOLD.md` §4.
 */
const planning = {
    nav: {
        lists: 'Lister',
        list: 'Liste',
        /*
         * «Gjøremål», ikke «Oppgaver». Sistnevnte er allerede opptatt av `parent.nav.chores`, og to
         * pilerader som begge sier «Oppgaver» om to helt forskjellige ting er ikke til å tyde.
         */
        tasks: 'Gjøremål',
    },

    lists: {
        title: 'Lister',
        loading: 'Henter listene …',
        empty: 'Ingen lister akkurat nå.',
        emptyHelp: 'Start en når huset trenger å huske noe sammen.',
        newList: 'En ny liste',
        newListTitle: 'En ny liste',
        listTitle: 'Hva er den til',
        listTitlePlaceholder: 'Dagligvarer',
        kindLabel: 'Hva slags',
        start: 'Start lista',
        startFailed: 'Lista kunne ikke startes.',
        outstanding: '{count} igjen',
        oneOutstanding: 'Én igjen',
        allTicked: 'Alt er huket av',
        nothingOnIt: 'Ingenting på den ennå',
        open: 'Åpne {title}',

        kind: {
            none: 'En liste',
            groceries: 'Dagligvarer',
            shopping: 'Handling',
            hardware: 'Byggevarer',
            packing: 'Pakking',
            toFix: 'Å fikse',
            other: 'Annet',
        },
    },

    list: {
        loading: 'Henter lista …',
        notFound: 'Den lista finnes ikke her.',
        notFoundHelp: 'Den kan ha blitt lagt bort.',
        backToLists: 'Alle listene',
        outstandingHeading: 'Står igjen',
        ticked: 'I handlekurven',
        empty: 'Ingenting på denne lista ennå.',
        emptyHelp: 'Skriv den første linja nedenfor.',
        addItem: 'En linje til',
        itemTitle: 'Hva som skal handles',
        itemTitlePlaceholder: 'Melk',
        quantity: 'Hvor mye',
        quantityHint: 'Skriv det som du sier det — 2 l, 3 stk, ei pakke.',
        quantityPlaceholder: '2 l',
        note: 'Noe mer',
        add: 'Legg den på',
        remove: 'Ta {title} av lista',
        clearTicked: 'Rydd bort det som er huket av',
        archive: 'Legg lista bort',
        archived: 'Denne lista er lagt bort.',
        addFailed: 'Linja kunne ikke legges til.',
        tickFailed: 'Den linja kunne ikke endres.',
        removeFailed: 'Linja kunne ikke tas av.',
        clearFailed: 'Lista kunne ikke ryddes.',
        archiveFailed: 'Lista kunne ikke legges bort.',
    },

    tasks: {
        title: 'Gjøremål',
        subtitle: 'Det huset fortsatt må ta seg av',
        loading: 'Henter tavla …',
        empty: 'Ingenting venter.',
        emptyHelp: 'Skriv det ned når det dukker opp.',

        scope: {
            label: 'Hvilke gjøremål som vises',
            mine: 'Det som angår meg',
            household: 'Hele huset',
        },

        band: {
            overdue: 'Skulle vært gjort',
            dueToday: 'I dag',
            mine: 'Mine',
            unassigned: 'Ingen har tatt disse',
            elsewhere: 'Noen andre har disse',
        },

        newTask: 'Skriv noe ned',
        newTaskTitle: 'Skriv noe ned',
        taskTitle: 'Hva som må gjøres',
        taskTitlePlaceholder: 'Ring rørleggeren',
        note: 'Noe verdt å vite',
        owner: 'Hvem',
        nobody: 'Ingen ennå',
        due: 'Ønskes gjort innen',
        noDate: 'Ingen dato',
        wantedBy: 'Ønskes innen {day}',
        save: 'Skriv det ned',

        done: 'Ferdig',
        take: 'Jeg tar den',
        release: 'La noen andre ta den',
        drop: 'Trengs ikke lenger',
        reopen: 'Sett den tilbake',
        reassign: 'Gi den til noen',
        reassignTitle: 'Gi den til noen',
        reassignTo: 'Hvem skal ha den',
        handBack: 'Den som rekker den',

        /**
         * Å flytte dagen til en oppgave — se den engelske kommentaren.
         *
         * ⚠ Ordene «utsett» og «forsink» står med vilje ikke her. Et hus som sier når det regner med
         * å rekke noe, innrømmer ingenting.
         */
        move: 'En annen dag',
        moveTitle: 'Når ønskes den gjort',
        moveDay: 'Ønskes gjort innen',
        /** Sier hva lagring gjør, ikke at det er farlig — se den engelske kommentaren. */
        moveClears: 'Lagrer du nå, står den uten dag, og da kan den aldri bli for sein.',
        moveUnchanged: 'Det er dagen den har fra før.',
        moveSave: 'Flytt den',

        actions: 'Hva som skal skje med {title}',

        addFailed: 'Det kunne ikke skrives ned.',
        completeFailed: 'Den kunne ikke merkes som ferdig.',
        takeFailed: 'Du kunne ikke ta det gjøremålet.',
        releaseFailed: 'Du kunne ikke la noen andre ta det gjøremålet.',
        dropFailed: 'Den kunne ikke legges til side.',
        reopenFailed: 'Den kunne ikke settes tilbake.',
        reassignFailed: 'Den kunne ikke gis videre.',
        moveFailed: 'Den kunne ikke flyttes.',
    },
} as const;

export default planning;
