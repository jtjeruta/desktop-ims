import clsx from 'clsx'
import { usePathname, useRouter } from 'next/navigation'
import { IconType } from 'react-icons'
import { RiDashboardLine } from 'react-icons/ri'
import { MdPointOfSale } from 'react-icons/md'
import {
    FaBoxes,
    FaStore,
    FaTags,
    FaTape,
    FaUsers,
    FaWarehouse,
} from 'react-icons/fa'
import { useAppContext } from '../../contexts/AppContext/AppContext'
import { useAuthContext } from '../../contexts/AuthContext/AuthContext'
import { FiLogOut } from 'react-icons/fi'
import { GiExpense, GiReceiveMoney } from 'react-icons/gi'

type PageGroupType = {
    title: string
    pages: PageType[]
}

type PageType = {
    text: string
    active: boolean
    icon?: IconType
    onClick?: () => void
}

const Sidebar = () => {
    const router = useRouter()
    const pathname = usePathname()
    const AppContext = useAppContext()
    const AuthContext = useAuthContext()

    const mainPages: PageType[] = [
        {
            text: 'Reporting',
            active: pathname === '/reporting',
            onClick: () => sideBarRedirect('/reporting'),
            icon: RiDashboardLine,
        },
        {
            text: 'Inventory',
            active:
                pathname === '/inventory' || pathname.startsWith('/inventory/'),
            icon: FaBoxes,
            onClick: () => sideBarRedirect('/inventory'),
        },
        {
            text: 'Sales Orders',
            active:
                pathname === '/sales-orders' ||
                pathname.startsWith('/sales-orders/'),
            icon: MdPointOfSale,
            onClick: () => sideBarRedirect('/sales-orders'),
        },
        {
            text: 'Purchase Orders',
            active:
                pathname === '/purchase-orders' ||
                pathname.startsWith('/purchase-orders/'),
            icon: FaTags,
            onClick: () => sideBarRedirect('/purchase-orders'),
        },
        {
            text: 'Vendors',
            active: pathname === '/vendors',
            icon: FaStore,
            onClick: () => sideBarRedirect('/vendors'),
        },
        {
            text: 'Warehouses',
            active:
                pathname === '/warehouses' ||
                pathname.startsWith('/warehouses/'),
            icon: FaWarehouse,
            onClick: () => sideBarRedirect('/warehouses'),
        },
        {
            text: 'Expenses',
            active: pathname === '/expenses',
            icon: GiExpense,
            onClick: () => sideBarRedirect('/expenses'),
        },
        {
            text: 'Receivables',
            active: pathname === '/receivables',
            icon: GiReceiveMoney,
            onClick: () => sideBarRedirect('/receivables'),
        },
    ]

    function sideBarRedirect(path: string) {
        AppContext.setSidebarOpen(false)
        router.push(path)
    }

    const settingsPages: PageType[] = [
        {
            text: 'Users',
            active: pathname === '/users',
            icon: FaUsers,
            onClick: () => sideBarRedirect('/users'),
        },
        {
            text: 'Backups',
            active: pathname === '/backups',
            icon: FaTape,
            onClick: () => sideBarRedirect('/backups'),
        },
    ]

    const pageGroups: PageGroupType[] = [
        {
            title: 'Pages',
            pages: mainPages,
        },
        {
            title: 'Settings',
            pages: settingsPages,
        },
    ]

    return (
        <div
            className={clsx(
                'transition-all absolute md:static h-full z-20 overflow-x-hidden shrink-0',
                AuthContext.user?.role === 'admin'
                    ? AppContext.sidebarOpen
                        ? 'w-64'
                        : 'w-0 md:w-64'
                    : 'w-0'
            )}
        >
            <div className="bg-[#fbfaf7] w-64 h-full flex flex-col border-r border-[#ece7df]">
                <div className="flex items-center gap-3 px-5 pt-6 pb-2">
                    <div className="h-9 w-9 rounded-lg bg-slate-900 text-white flex items-center justify-center text-sm font-semibold">
                        I
                    </div>
                    <div>
                        <p className="text-sm font-semibold tracking-wide text-slate-900">
                            INVENTORY
                        </p>
                        <p className="text-xs text-gray-400">System Ledger</p>
                    </div>
                </div>
                <div className="flex flex-col gap-6 px-3 py-4 overflow-y-auto">
                    {pageGroups.map((pageGroup) => (
                        <div key={pageGroup.title} className="flex flex-col gap-1">
                            <p className="px-3 pb-1 text-[11px] uppercase tracking-[0.14em] text-gray-400">
                                {pageGroup.title}
                            </p>
                            {pageGroup.pages.map((page) => (
                                <button
                                    key={page.text}
                                    type="button"
                                    className={clsx(
                                        'flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-left cursor-pointer',
                                        page.active
                                            ? 'bg-[#f6e6d8] text-[#c45c26] font-medium'
                                            : 'text-gray-600 hover:bg-white'
                                    )}
                                    onClick={page.onClick}
                                >
                                    {page.icon && <page.icon className="text-base" />}
                                    <span>{page.text}</span>
                                </button>
                            ))}
                        </div>
                    ))}
                </div>
                <div className="mt-auto p-4">
                    <button
                        type="button"
                        className="flex w-full items-center justify-center gap-2 rounded-lg bg-slate-900 px-3 py-2.5 text-sm text-white cursor-pointer"
                        onClick={() => {
                            AuthContext.logout()
                            router.push('/login')
                        }}
                    >
                        <FiLogOut />
                        <span>Log Out</span>
                    </button>
                </div>
            </div>
        </div>
    )
}

export default Sidebar
