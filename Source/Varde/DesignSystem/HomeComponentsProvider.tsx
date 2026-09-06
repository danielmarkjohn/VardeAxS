import { CratisComponentsProvider } from '@cratis/components/Common';
import { PrimeReactProvider } from 'primereact/api';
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
 * The single place Varde's component theming is wired.
 *
 * Components 4 owns renderer-independent structure, imported by the host through
 * its `tokens` and `styles` entry points. `useTheme` maps its `--cratis-*`
 * variables directly onto Varde's design tokens; the optional baked Components
 * theme is deliberately not imported.
 *
 * PrimeReact remains only for the direct `NumberInput` island. Its own provider
 * keeps that island unstyled and applies `homePtPreset`; `ripple` is retained for
 * the Prime chrome and neutralised by that preset.
 */
export const HomeComponentsProvider = ({ children }: HomeComponentsProviderProps) => (
    <CratisComponentsProvider>
        <PrimeReactProvider value={{ unstyled: true, pt: homePtPreset, ripple: true }}>
            {children}
        </PrimeReactProvider>
    </CratisComponentsProvider>
);
