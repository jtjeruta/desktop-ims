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
]
