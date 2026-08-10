/*
 * Kjøkkenet — hva huset spiser, og hvem som planlegger det.
 *
 * «Hva er det til middag?» er spørsmålet modulen finnes for, og det må kunne besvares av den som
 * står ved nettbrettet. Derfor er `/house/meals` skrevet for hvem som helst, mens planleggeren på
 * `/parent/kitchen` får være tettere.
 */
const kitchen = {
    nav: {
        meals: 'Måltider',
        planner: 'Middagsplan',
    },
} as const;

export default kitchen;
