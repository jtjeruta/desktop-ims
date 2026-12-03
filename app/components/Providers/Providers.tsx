'use client'

import { ReactNode, useLayoutEffect, useState } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { usePathname, useRouter } from 'next/navigation'
import { useAppContext, AppContextProvider } from '../../contexts/AppContext/AppContext'
import {
    AuthContextProvider,
    useAuthContext,
} from '../../contexts/AuthContext/AuthContext'
import NotificationsList from '../NotificationList/NotificationList'
import LoadingScreen from '../LoadingScreen/LoadingScreen'
import { findRoute } from '../../routes'
import { healthCheck, needsSetup } from '../../apis/AuthAPI'

function AppShell({ children }: { children: ReactNode }) {
    const AppContext = useAppContext()
    const AuthContext = useAuthContext()
    const router = useRouter()
    const pathname = usePathname()

    async function waitForHealthCheck() {
        while (true) {
            const [success] = await healthCheck()
            if (success) return success
            await new Promise((resolve) => setTimeout(resolve, 1000))
        }
    }

    useLayoutEffect(() => {
        async function init() {
            const foundRoute = findRoute(pathname)

            await waitForHealthCheck()
            AppContext.removeLoading('health-check')

            const needsSetupRes = await needsSetup()
            if (!needsSetupRes[0]) return router.push('/500')
            if (needsSetupRes[1]) return router.push('/setup')

            const verifyRes = await AuthContext.verifyToken()
            if (!verifyRes[0]) {
                return router.push('/login')
            } else if (!foundRoute) {
                return router.push('/404')
            } else if (
                verifyRes[1].role === 'employee' &&
                !['everyone', 'employee', 'authenticated'].includes(
                    foundRoute.access
                )
            ) {
                return router.push('/sales-orders')
            } else if (
                verifyRes[1].role === 'admin' &&
                !['everyone', 'admin', 'authenticated'].includes(
                    foundRoute.access
                )
            ) {
                return router.push('/reporting')
            }
        }

        init()
    }, [])

    return (
        <>
            <NotificationsList />
            <LoadingScreen />
            {children}
        </>
    )
}

export default function Providers({ children }: { children: ReactNode }) {
    const [queryClient] = useState(
        () =>
            new QueryClient({
                defaultOptions: {
                    queries: {
                        staleTime: 60_000,
                    },
                },
            })
    )

    return (
        <QueryClientProvider client={queryClient}>
            <AppContextProvider>
                <AuthContextProvider>
                    <AppShell>{children}</AppShell>
                </AuthContextProvider>
            </AppContextProvider>
        </QueryClientProvider>
    )
}
