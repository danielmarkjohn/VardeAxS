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
        /** Den eneste beskjeden på skjermen. Fire ord, ingenting å tyde. */
        hint: 'Trykk på ditt eget bilde',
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
