const path = require('path')
require('dotenv').config({
    path: path.join(__dirname, '../.env'),
    quiet: true,
})

/** @type {import('next').NextConfig} */
const nextConfig = {
    reactStrictMode: false,
    serverExternalPackages: [
        'mongoose',
        'bcrypt',
        '@aws-sdk/client-s3',
        'jsonwebtoken',
        'node-cron',
    ],
    turbopack: {
        root: __dirname,
    },
    compiler: {
        styledComponents: true,
    },
    env: {
        NEXT_PUBLIC_SERVER_URL: process.env.NEXT_PUBLIC_SERVER_URL,
    },
}

module.exports = nextConfig
