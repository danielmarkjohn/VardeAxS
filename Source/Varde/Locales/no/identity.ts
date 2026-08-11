const identity = {
    pin: {
        label: 'Skriv PIN-koden din',
        /** «tall» og ikke «siffer»: en sjuåring kan det første ordet. */
        progress: '{entered} av {length} tall skrevet inn',
        pickSomeoneElse: 'Velg noen andre',
        deleteLastDigit: 'Slett siste tall',
    },

    /** Innloggingsskjermen. Den skal virke på gjenkjenning alene. */
    picker: {
        title: 'Hvem er det?',
        /** Den eneste beskjeden på skjermen — på en skjerm noen holder. Veggnettbrettet viser den ikke. */
        hint: 'Trykk på ditt eget bilde',
        /** Klokka på hvileskjermen, lest opp. Tallene er skjult for skjermleseren; dette sies i stedet. */
        clockReading: 'Klokka er {time}, {date}',
        loading: 'Finner alle …',
        empty: 'Ingen bor her ennå',
        chooseMember: 'Logg inn som {name}',
    },

    signIn: {
        /** Reserveløsninger — serveren sender sin egen tekst når den rekker å svare. */
        wrongPin: 'Den PIN-koden stemte ikke.',
        lockedOut: 'For mange forsøk. Vent litt.',
        unavailable: 'Får ikke kontakt med hjemmeserveren.',
    },

    /** «Jeg er ferdig», ikke «Logg ut» — hun blir ferdig med oppgavene, ikke med en økt. */
    signOut: 'Jeg er ferdig',
} as const;

export default identity;
