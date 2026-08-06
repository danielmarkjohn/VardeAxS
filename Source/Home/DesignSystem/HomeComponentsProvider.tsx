import { CratisComponentsProvider } from '@cratis/components/Common';
import type { ReactNode } from 'react';

import { homePtPreset } from './homePtPreset';
// Importing the theme module is what boots the palette: it applies `data-theme`,
// `data-surface` and injects the PrimeReact/Cratis variable bridge at module
// load, before React's first render, so nothing ever paints in the wrong colours
// and then corrects itself a frame later.
import './useTheme';

/** Props for {@link HomeComponentsProvider}. */
export interface HomeComponentsProviderProps {
    children: ReactNode;
}

/**
 * The single place HomeApp's component theming is wired.
 *
 * `unstyled: true` removes PrimeReact's own CSS entirely — no theme stylesheet
 * is imported anywhere in this codebase, and none may be. A baked theme ships
 * literal hex values that no variable can override, which is how an app for a
 * seven-year-old quietly ends up wearing enterprise teal. With `unstyled`, that
 * is structurally impossible: `homePtPreset` is the only source of widget
 * visuals, and every class in it resolves to a HomeApp token.
 *
 * `ripple: true` stays on because Cratis chrome expects it. The ink span it
 * produces is neutralised in the preset — see the ripple note there.
 */
export const HomeComponentsProvider = ({ children }: HomeComponentsProviderProps) => (
    <CratisComponentsProvider value={{ unstyled: true, pt: homePtPreset, ripple: true }}>
        {children}
    </CratisComponentsProvider>
);
