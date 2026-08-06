const identity = {
    pin: {
        label: 'Skriv PIN-koden din',
        /** «tall» og ikke «siffer»: en sjuåring kan det første ordet. */
        progress: '{entered} av {length} tall skrevet inn',
        pickSomeoneElse: 'Velg noen andre',
        deleteLastDigit: 'Slett siste tall',
    },
} as const;

export default identity;
