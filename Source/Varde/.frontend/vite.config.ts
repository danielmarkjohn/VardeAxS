import { fileURLToPath } from 'node:url';

import { EmitMetadataPlugin } from '@cratis/arc.vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vitest/config';

/**
 * The Varde frontend host.
 *
 * The host lives in a DOT directory (`.frontend`) so it sits next to the backend
 * slices without a wildcard glob anywhere in the repo ever accidentally
 * compiling, linting or bundling it as application code. Every tool that has to
 * see it — this config's `root`, the tsconfig `include`, and the `@source`
 * directives in `index.css` — names the dot segment literally, because `*` and
 * `**` never match a directory whose name starts with a dot.
 *
 * `defineConfig` comes from `vitest/config` rather than `vite`, which is what
 * carries the types for the `test` block at the bottom. Keep it that way: this
 * file used to open with a `/// <reference types="vitest/config" />` directive as
 * well, and that directive was removed rather than exempted, because
 * `@typescript-eslint/triple-slash-reference` rejects it and it named the same
 * types the import already brings in.
 */
export default defineConfig(({ mode }) => ({
    root: fileURLToPath(new URL('./', import.meta.url)),

    // Production is served beneath the existing AxSphere homepage. Development remains rooted.
    base: mode === 'development' ? '/' : '/family/',

    // Static assets (favicon, avatar artwork, the web manifest) stay beside the
    // backend project, not inside the host directory.
    publicDir: fileURLToPath(new URL('../public', import.meta.url)),

    optimizeDeps: {
        exclude: ['tslib'],
    },

    esbuild: {
        supported: {
            'top-level-await': true,
        },
    },

    build: {
        // ASP.NET serves the built bundle from the project's wwwroot.
        outDir: fileURLToPath(new URL('../wwwroot', import.meta.url)),
        // Clear stale hashed bundles so an old build never ships inside the
        // container image alongside the new one.
        emptyOutDir: true,
        assetsDir: 'assets',
        modulePreload: false,
        target: 'esnext',
        cssCodeSplit: false,
    },

    plugins: [
        react(),
        tailwindcss(),
        EmitMetadataPlugin({
            tsconfigPath: fileURLToPath(new URL('./tsconfig.json', import.meta.url)),
        }) as never,
    ],

    resolve: {
        // Two installed copies of @cratis/fundamentals give two distinct Guid
        // class identities, which silently breaks Guid command serialization;
        // duplicate React instances crash hooks outright.
        dedupe: ['@cratis/fundamentals', 'react', 'react-dom', 'react/jsx-runtime'],
        alias: {
            Components: fileURLToPath(new URL('../Components', import.meta.url)),
            DesignSystem: fileURLToPath(new URL('../DesignSystem', import.meta.url)),
            // Must mirror the `paths` entries in tsconfig.json — tsc resolves through those and
            // Vite through these, and a mismatch type-checks clean while failing to bundle.
            // Both aliases land on real files under ../Locales, so `'Strings'` and
            // `'Locales/Strings'` resolve to the same id and the module — which owns the mutable
            // `currentLocale` — is instantiated once.
            Strings: fileURLToPath(new URL('../Locales/Strings.ts', import.meta.url)),
            Locales: fileURLToPath(new URL('../Locales', import.meta.url)),
        },
    },

    server: {
        port: 9000,
        open: false,
        proxy: {
            '/api': { target: 'http://localhost:5000', ws: true },
            '/.cratis': { target: 'http://localhost:5000', ws: true },
            '/swagger': { target: 'http://localhost:5000' },
            '/openapi': { target: 'http://localhost:5000' },
        },
    },

    test: {
        globals: true,
        environment: 'jsdom',
        isolate: false,
        fileParallelism: false,
        passWithNoTests: true,
        pool: 'threads',
        include: ['../**/for_*/when_*/**/*.ts', '../**/for_*/**/when_*.ts'],
        exclude: ['../wwwroot/**', '../node_modules/**', 'node_modules/**', '../**/given/**'],
        coverage: {
            provider: 'v8',
            exclude: ['**/for_*/**', '**/wwwroot/**', '**/*.d.ts'],
        },
    },
}));
