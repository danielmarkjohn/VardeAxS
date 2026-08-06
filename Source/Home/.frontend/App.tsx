import { Arc } from '@cratis/arc.react';
import { Button, EmptyState, Icon, LanguageToggle, PageHeader, PageShell } from 'Components';
import { HomeComponentsProvider, useSurfaceMode, useTheme } from 'DesignSystem';
import strings, { acceptLanguageHeader, getAcceptLanguage } from 'Strings';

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
 * token layer, the pass-through preset, the theme bridge and the strings module
 * are all exercised on boot rather than the first time somebody opens a screen.
 */
const Placeholder = () => {
    const { theme, toggleTheme } = useTheme();
    const { surface, setSurface } = useSurfaceMode();

    return (
        <PageShell variant={surface}>
            <PageHeader
                title={strings.app.name}
                subtitle={strings.app.placeholder.subtitle}
                actions={
                    <>
                        <Button
                            variant='secondary'
                            iconLeft={theme === 'dark' ? 'sun' : 'moon'}
                            onClick={toggleTheme}
                        >
                            {theme === 'dark' ? strings.app.theme.light : strings.app.theme.dark}
                        </Button>
                        <Button
                            variant='secondary'
                            iconLeft='house'
                            onClick={() => setSurface(surface === 'kiosk' ? 'phone' : 'kiosk')}
                        >
                            {surface === 'kiosk' ? strings.app.surface.phone : strings.app.surface.kiosk}
                        </Button>
                        <LanguageToggle hideLabel />
                    </>
                }
            />

            <EmptyState
                icon='sparkle'
                tone='celebrate'
                title={strings.app.placeholder.title}
                description={strings.app.placeholder.description}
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

/**
 * Root component: the Arc client, the theming provider, and whatever the router
 * mounts.
 *
 * `httpHeadersCallback` is what keeps the two halves of the app speaking the
 * same language. It is a CALLBACK rather than a captured value on purpose — it
 * is invoked per request, so flipping the language toggle changes what the very
 * next command sends without a reload, and the backend's request-localization
 * middleware resolves its validator messages from that header. Without it each
 * half would negotiate language on its own, which is how a page ends up
 * rendering Norwegian chrome around an English validation error with both halves
 * individually "correct".
 */
const App = () => (
    <Arc
        development={import.meta.env.MODE === 'development'}
        httpHeadersCallback={() => ({ [acceptLanguageHeader]: getAcceptLanguage() })}
    >
        <HomeComponentsProvider>
            <a className='home-skip-link' href='#main'>
                {strings.app.skipToBoard}
            </a>
            <main id='main' className='flex min-h-0 flex-1 flex-col'>
                <Placeholder />
            </main>
        </HomeComponentsProvider>
    </Arc>
);

export default App;
