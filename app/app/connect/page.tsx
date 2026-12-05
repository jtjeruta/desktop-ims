'use client'

import { useEffect, useState } from 'react'
import QRCode from 'react-qr-code'
import UserLayout from '../../components/UserLayout/UserLayout'
import Alert from '../../components/Alert/Alert'
import Card from '../../components/Card/Card'

const ConnectPage = () => {
    const [appUrl, setAppUrl] = useState('')

    useEffect(() => {
        setAppUrl(window.location.origin)
    }, [])

    return (
        <UserLayout>
            <div className="flex flex-col items-center h-full gap-10">
                <Alert
                    type="info"
                    content="Scan the QR code to redirect to the app"
                />
                <div className="max-w-sm">
                    <Card bodyClsx="!p-3">
                        {appUrl ? (
                            <QRCode
                                size={256}
                                style={{
                                    height: 'auto',
                                    maxWidth: '100%',
                                    width: '100%',
                                }}
                                value={appUrl}
                                viewBox={`0 0 256 256`}
                            />
                        ) : null}
                    </Card>
                </div>

                <p>
                    Or you can use this link:{' '}
                    <a
                        className="text-[#c45c26]"
                        target="_blank"
                        rel="noreferrer"
                        href={appUrl}
                    >
                        {appUrl}
                    </a>
                </p>
            </div>
        </UserLayout>
    )
}

export default ConnectPage
