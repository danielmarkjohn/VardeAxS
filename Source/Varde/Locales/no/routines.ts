/*
 * Rutiner — de samme få stegene, i samme rekkefølge, hver morgen og hver kveld.
 *
 * Siden på `/house/routines` er den viktigste: en rutine er en rekkefølge noen går gjennom akkurat
 * nå, så ordene må være korte nok til å leses stående med en tannbørste i hånda. Katalogen på
 * `/parent/routineplans` er der stegene skrives, og den får være ordrikere.
 */
const routines = {
    nav: {
        routines: 'Rutiner',
        today: 'Rutinen i dag',
        catalog: 'Rutineplaner',
    },
} as const;

export default routines;
