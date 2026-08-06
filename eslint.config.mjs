import path from 'node:path';
import { fileURLToPath } from 'node:url';
import arc from '@cratis/eslint-plugin-arc';
import { FlatCompat } from '@eslint/eslintrc';
import js from '@eslint/js';
import eslint from '@eslint/js';
import typescriptEslint from '@typescript-eslint/eslint-plugin';
import tsParser from '@typescript-eslint/parser';
import noNull from 'eslint-plugin-no-null';

// The Cratis proxy generator writes `// eslint-disable-next-line header/header` into every file it
// emits, so eslint must know that rule name or it errors on ~93 generated files it was told to skip.
// The banner rule itself is gone deliberately — it mandated a copyright header, which contradicts the
// no-licence-header invariant in .ai/rules/general.md — so this is a no-op that exists only to keep
// the generator's disable comments resolvable. Regenerating the proxies will not remove them.
const header = {
    rules: {
        header: {
            meta: { schema: false },
            create: () => ({}),
        },
    },
};
import globals from 'globals';
import tseslint from 'typescript-eslint';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const compat = new FlatCompat({
    baseDirectory: __dirname,
    recommendedConfig: js.configs.recommended,
    allConfig: js.configs.all,
});

const getRules = configArray => {
    let rules = {};

    const addRulesFromObject = config => {
        if (config.hasOwnProperty('rules')) {
            rules = {
                ...rules,
                ...config.rules,
            };
        }
    };

    if (Array.isArray(configArray)) {
        for (const config of configArray) {
            addRulesFromObject(config);
        }
    } else {
        addRulesFromObject(configArray);
    }

    return rules;
};

const rules = {
    ...getRules(eslint.configs.recommended),
    ...getRules(tseslint.configs.recommended),
    ...{
        'no-irregular-whitespace': 0,
        semi: [2, 'always'],
        'react/display-name': 0,
        'react/react-in-jsx-scope': 0,
        'no-prototype-builtins': 0,

        '@typescript-eslint/no-unused-vars': [
            'error',
            {
                ignoreRestSiblings: true,
            },
        ],

        '@typescript-eslint/no-explicit-any': 'error',
        '@typescript-eslint/explicit-module-boundary-types': 0,
        '@typescript-eslint/no-non-null-assertion': 0,
        '@typescript-eslint/no-empty-function': 'error',
        '@typescript-eslint/no-var-requires': 'error',
        '@typescript-eslint/ban-ts-comment': 0,
        "@typescript-eslint/no-empty-interface": 0,

        // Every person-facing string comes from Locales/ — see .ai/rules/localization.md. The
        // backend half of this is specced in Resources/for_messageParity; this is the frontend half,
        // and it exists for the same reason: a raw string compiles, renders, and is only ever
        // noticed by the person it is shown to in the wrong language. `noStrings` catches the
        // `{'text'}` form as well as the bare text node, because both are what a hurried edit
        // actually looks like.
        // `allowedStrings` is punctuation and digits only — a separator, a required-field marker, a
        // sign in front of a number whose unit is already localized beside it. Nothing that carries
        // meaning in a language belongs in this list; if a word ends up here, the fix is a locale key.
        'react/jsx-no-literals': [
            'error',
            { noStrings: true, ignoreProps: true, allowedStrings: ['—', '+', '*', '0'] },
        ],
    },
};

const reactCompat = compat.extends('plugin:react/recommended');
const reactPlugin = reactCompat[0].plugins.react;

const defaultConfig = [
    {
        ignores: [
            '**/*.d.ts',
            '**/*.scss.d.ts',
            '**/tsconfig.*',
            '**/wallaby.js',
            '**/*.js',
            '**/dist/**',
            '**/node_modules/**',
            '**/wwwroot/**',
            '**/templates/**',
            '**/Api/**',
            '**/rollup.config.mjs'
        ],
    },
    {
        files: ['**/*.ts', '**/*.tsx'],

        plugins: {
            '@typescript-eslint': typescriptEslint,
            react: reactPlugin,
            header,
            'no-null': noNull
        },

        rules: rules,

        languageOptions: {
            globals: {
                ...globals.browser,
            },
            parser: tsParser,
            sourceType: 'module',
        },

        settings: {
            react: {
                version: 'detect',
            },
        },
    },
    // The Cratis proxy generator writes `.ts` proxies straight into the slice folders, so a
    // generated file sits BESIDE hand-written TypeScript with no path or naming difference —
    // `Chores/Board/Board.ts` is generated, `Chores/Board/boardState.ts` is not. A path glob
    // therefore cannot separate them, and flat config cannot match on file content. Linting them
    // is pointless anyway: every Release build rewrites them, so a finding is either unfixable
    // here or belongs upstream in Cratis.
    //
    // `skip-generated-proxies` is a processor, which is the one hook eslint gives that does see the
    // file's text: it reads the `// @generated by Cratis` banner (line 1 of every emitted proxy)
    // and returns no lintable blocks for those files, passing everything else through unchanged
    // under its original filename. `supportsAutofix` keeps `--fix` working on the hand-written
    // files that flow through, which `yarn lint` relies on.
    //
    // Only the processor is taken, not `arc.configs.recommended` — that also switches on the MVVM
    // rules (`no-hooks-in-view-model`, `no-direct-mobx-react-import`), and this app has no view
    // models and no MobX. Scoped to `**/*.ts` because the generator emits nothing else.
    {
        files: ['**/*.ts'],
        processor: arc.processors['skip-generated-proxies'],
    },
    {
        files: ['**/for_*/**/*.ts'],
        rules: {
            '@typescript-eslint/naming-convention': 0,
            '@typescript-eslint/no-unused-expressions': 0,
            "@typescript-eslint/no-empty-function": "off",
            'no-restricted-globals': 0,
        },
    },
];

const config = tseslint.config(...defaultConfig);
export default config;
