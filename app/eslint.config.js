const next = require('eslint-config-next/core-web-vitals')

module.exports = [
    {
        ignores: ['node_modules/**', '.next/**', 'out/**', 'build/**'],
    },
    ...next.map((config) => {
        if (config.ignores && !config.plugins && !config.rules) return config

        const plugins = config.plugins ? Object.keys(config.plugins) : []
        const rules = { ...config.rules }

        if (plugins.includes('react-hooks')) {
            rules['no-console'] = ['warn', { allow: ['info', 'error'] }]
            rules['react-hooks/exhaustive-deps'] = 'off'
            rules['react-hooks/incompatible-library'] = 'off'
            rules['react-hooks/refs'] = 'off'
            rules['react-hooks/set-state-in-effect'] = 'off'
            rules['react-hooks/immutability'] = 'off'
        }

        if (plugins.includes('@typescript-eslint')) {
            rules['@typescript-eslint/no-unused-vars'] = 'error'
        }

        return { ...config, rules }
    }),
    {
        files: [
            'lib/**/*.js',
            'tests/**/*.js',
            'migrations/**/*.js',
            'scripts/**/*.js',
            'instrumentation.js',
        ],
        languageOptions: {
            ecmaVersion: 2022,
            sourceType: 'commonjs',
            globals: {
                require: 'readonly',
                module: 'readonly',
                exports: 'readonly',
                process: 'readonly',
                console: 'readonly',
                __dirname: 'readonly',
                __filename: 'readonly',
                Buffer: 'readonly',
                setTimeout: 'readonly',
                clearTimeout: 'readonly',
                setInterval: 'readonly',
                clearInterval: 'readonly',
                URL: 'readonly',
                URLSearchParams: 'readonly',
                Response: 'readonly',
                Request: 'readonly',
                describe: 'readonly',
                it: 'readonly',
                before: 'readonly',
                after: 'readonly',
                beforeEach: 'readonly',
                afterEach: 'readonly',
            },
        },
        rules: {
            'no-console': ['warn', { allow: ['info', 'error'] }],
            'react-hooks/rules-of-hooks': 'off',
            'react-hooks/exhaustive-deps': 'off',
        },
    },
]
