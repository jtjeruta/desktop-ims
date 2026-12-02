const js = require('@eslint/js')
const prettier = require('eslint-config-prettier')
const globals = require('globals')

module.exports = [
    js.configs.recommended,
    {
        languageOptions: {
            ecmaVersion: 2022,
            sourceType: 'commonjs',
            globals: {
                ...globals.node,
                ...globals.mocha,
            },
        },
        rules: {
            'no-console': ['warn', { allow: ['info', 'error'] }],
        },
    },
    prettier,
]
