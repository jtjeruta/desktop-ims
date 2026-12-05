import type { ReactNode } from 'react'
import '../styles/globals.css'
import Providers from '../components/Providers/Providers'

export const metadata = {
    title: 'IMS',
}

export const dynamic = 'force-dynamic'

export default function RootLayout({ children }: { children: ReactNode }) {
    return (
        <html lang="en">
            <body>
                <Providers>{children}</Providers>
            </body>
        </html>
    )
}
