const household = {
    avatarPicker: {
        label: 'Choose a picture',
        /** Announced for an avatar another member already signs in with. */
        taken: '{avatar}, already taken',
    },

    /**
     * The avatar catalogue.
     *
     * These are load-bearing for authentication, not decoration: a seven-year-old signs in by
     * finding her picture, and the name beside it is what she is read by a screen reader and what a
     * parent says out loud ("tap the fox"). The keys are the stable `Home.Common.Avatar` values and
     * never change; only these labels do.
     */
    avatars: {
        fox: 'Fox',
        cat: 'Cat',
        dog: 'Dog',
        owl: 'Owl',
        bear: 'Bear',
        rabbit: 'Rabbit',
        frog: 'Frog',
        penguin: 'Penguin',
        dragon: 'Dragon',
        unicorn: 'Unicorn',
        astronaut: 'Astronaut',
        robot: 'Robot',
    },
} as const;

export default household;
