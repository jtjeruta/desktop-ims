import { FC } from 'react'
import { FaArrowLeft } from 'react-icons/fa'
import { useRouter } from 'next/navigation'
import Navbar from '../Navbar/Navbar'
import Backdrop from '../Sidebar/Backdrop'
import Sidebar from '../Sidebar/Sidebar'

type Props = {
    children: React.ReactNode
    backButton?: boolean
}

const UserLayout: FC<Props> = (props) => {
    const router = useRouter()

    return (
        <div className="flex flex-col overflow-y-hidden h-screen bg-[#f6f5f2]">
            <Navbar />
            <div className="grow flex overflow-y-auto relative">
                <Backdrop />
                <Sidebar />
                <div className="grow p-4 md:p-8 overflow-x-auto">
                    {props.backButton && (
                        <button
                            type="button"
                            className="mb-4 inline-flex items-center gap-2 text-sm text-gray-500 cursor-pointer"
                            onClick={() => router.back()}
                        >
                            <FaArrowLeft />
                            <span>Back</span>
                        </button>
                    )}
                    {props.children}
                </div>
            </div>
        </div>
    )
}

export default UserLayout
