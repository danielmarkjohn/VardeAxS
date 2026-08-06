import { Button, EmptyState, Icon, PageHeader, PageShell } from 'Components';
import { HomeComponentsProvider, useSurfaceMode, useTheme } from 'DesignSystem';

/**
 * The application shell.
 *
 * Only two things belong in this file: the provider stack, and the router that
 * mounts the feature slices. Feature screens live beside the backend code they
 * belong to — `Chores/Board/BoardPage.tsx`, `Household/Members/…` — and are
 * added by the slice that owns them, not here.
 *
 * The placeholder below is what the app renders before the first slice is
 * mounted. It is deliberately built out of real design-system components so the
 * token layer, the pass-through preset and the theme bridge are all exercised on
 * boot rather than the first time somebody opens a screen.
 */
const Placeholder = () => {
    const { theme, toggleTheme } = useTheme();
    const { surface, setSurface } = useSurfaceMode();

    return (
        <PageShell variant={surface}>
            <PageHeader
                title='Home'
                subtitle='The board is not wired up yet — the chore slices mount here.'
                actions={
                    <>
                        <Button
                            variant='secondary'
                            iconLeft={theme === 'dark' ? 'sun' : 'moon'}
                            onClick={toggleTheme}
                        >
                            {theme === 'dark' ? 'Light' : 'Dark'}
                        </Button>
                        <Button
                            variant='secondary'
                            iconLeft='house'
                            onClick={() => setSurface(surface === 'kiosk' ? 'phone' : 'kiosk')}
                        >
                            {surface === 'kiosk' ? 'Phone size' : 'Kiosk size'}
                        </Button>
                    </>
                }
            />

            <EmptyState
                icon='sparkle'
                tone='celebrate'
                title='Design system is wired'
                description='Tokens, the unstyled PrimeReact preset and the theme bridge are all live. Mount a feature slice to replace this screen.'
                action={
                    <span className='inline-flex items-center gap-2 text-home-body-s text-home-text-tertiary'>
                        <Icon name='arrow-right' size={18} />
                        Source/Home/Chores/Board/BoardPage.tsx
                    </span>
                }
            />
        </PageShell>
    );
};

/** Root component: the theming provider plus whatever the router mounts. */
const App = () => (
    <HomeComponentsProvider>
        <a className='home-skip-link' href='#main'>
            Skip to the board
        </a>
        <main id='main' className='flex min-h-0 flex-1 flex-col'>
            <Placeholder />
        </main>
    </HomeComponentsProvider>
);

export default App;
