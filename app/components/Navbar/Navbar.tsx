import { FC } from 'react'
import { FiLogOut } from 'react-icons/fi'
import { GiHamburgerMenu } from 'react-icons/gi'
import { useAppContext } from '../../contexts/AppContext/AppContext'
import { useAuthContext } from '../../contexts/AuthContext/AuthContext'
import { useRouter } from 'next/navigation'

const Navbar: FC = () => {
    const router = useRouter()
    const AppContext = useAppContext()
    const AuthContext = useAuthContext()
    const admin = AuthContext.user?.role === 'admin'

    return (
        <nav
            className={
                admin
                    ? 'md:hidden bg-[#fbfaf7] border-b border-[#ece7df]'
                    : 'bg-[#fbfaf7] border-b border-[#ece7df]'
            }
        >
            <div className="flex items-center justify-between px-3 py-3">
                <p className="text-sm font-semibold tracking-wide">INVENTORY</p>
                <button
                    type="button"
                    className="rounded-lg border border-[#ece7df] bg-white p-2 cursor-pointer"
                    onClick={() => {
                        if (admin) {
                            AppContext.setSidebarOpen((prev) => !prev)
                            return
                        }
                        AuthContext.logout()
                        router.push('/login')
                    }}
                >
                    {admin ? <GiHamburgerMenu /> : <FiLogOut />}
                </button>
            </div>
        </nav>
    )
}

export default Navbar
