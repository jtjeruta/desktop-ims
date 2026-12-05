import path from 'path'
import { config } from 'dotenv'
import { defineConfig } from 'drizzle-kit'

config({ path: path.join(__dirname, '../.env') })

export default defineConfig({
    schema: './db/schema.js',
    out: './drizzle',
    dialect: 'postgresql',
    dbCredentials: {
        url:
            process.env.DATABASE_URL ||
            'postgres://ims:ims@localhost:5432/ims',
    },
})
