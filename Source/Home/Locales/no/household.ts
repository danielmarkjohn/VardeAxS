const household = {
    avatarPicker: {
        label: 'Velg et bilde',
        taken: '{avatar} er allerede tatt',
    },

    /** Bildene medlemmene logger inn med. Nøklene er faste; bare navnene her endres. */
    avatars: {
        fox: 'Rev',
        cat: 'Katt',
        dog: 'Hund',
        owl: 'Ugle',
        bear: 'Bjørn',
        rabbit: 'Kanin',
        frog: 'Frosk',
        penguin: 'Pingvin',
        dragon: 'Drage',
        unicorn: 'Enhjørning',
        astronaut: 'Astronaut',
        robot: 'Robot',
    },
} as const;

export default household;
