/*
 * Familiekalenderen.
 *
 * Skrevet i husets register, ikke foreldrenes — se den engelske kommentaren. Alle kalenderskjermene
 * ligger under `/house/*`, der en sjuåring er en fullverdig leser, så ingenting her skal låte som en
 * beskjed fra en voksen til et barn.
 */
const calendar = {
    nav: {
        today: 'I dag',
        calendar: 'Kalender',
        event: 'Hendelse',
    },
} as const;

export default calendar;
