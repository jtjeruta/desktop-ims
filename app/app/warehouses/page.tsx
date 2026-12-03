'use client'

import { useLayoutEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import Button from '../../components/Button/Button'
import Card from '../../components/Card/Card'
import Table from '../../components/Table/Table'
import UserLayout from '../../components/UserLayout/UserLayout'
import { useAppContext } from '../../contexts/AppContext/AppContext'
import {
    WarehouseContextProvider,
    useWarehouseContext,
} from '../../contexts/WarehouseContext/WarehouseContext'
import { Warehouse, WarehouseProduct } from '../../contexts/WarehouseContext/types'
import { escapeRegExp } from '../../utils'
import AddEditWarehouseDialog from '../../components/AddEditWarehouseDialog/AddEditWarehouseDialog'
import TransferStockDialog from '../../components/TransferStockDialog/TransferStockDialog'
import {
    ProductContextProvider,
    useProductContext,
} from '../../contexts/ProductContext/ProductContext'
import SearchBar from '../../components/SearchBar/SearchBar'
import { ActionButton } from '../../components/ActionButton/ActionButton'
import ConfirmDialog from '../../components/ConfirmDialog/ConfirmDialog'

const inStockProducts = (warehouse: Warehouse) =>
    warehouse.products.filter((product) => product.stock > 0)

const nameMatches = (name: string, search: string) =>
    new RegExp(escapeRegExp(search), 'i').test(name)

const matchingProducts = (products: WarehouseProduct[], search: string) => {
    if (!search.trim()) return []
    return products.filter((product) =>
        nameMatches(product.source.name, search)
    )
}

const WarehousesPageContent = () => {
    const AppContext = useAppContext()
    const WarehouseContext = useWarehouseContext()
    const ProductContext = useProductContext()
    const router = useRouter()
    const [search, setSearch] = useState<string>('')
    const [page, setPage] = useState<number>(0)

    const filteredWarehouses = (WarehouseContext.warehouses || []).filter(
        (warehouse) => {
            const products = inStockProducts(warehouse).map(
                (product) => product.source.name
            )

            return [warehouse.name, ...products].some((item) =>
                nameMatches(`${item}`, search)
            )
        }
    )

    const handleAddWarehouse = () => {
        WarehouseContext.setSelectedWarehouse(null)
        AppContext.openDialog('add-edit-warehouse-dialog')
    }

    useLayoutEffect(() => {
        async function init() {
            const responses = await Promise.all([
                WarehouseContext.listWarehouses(),
                ProductContext.listProducts(),
            ])

            if (responses.some((response) => !response[0]))
                return router.push('/500')
        }

        init()
    }, [])

    return (
        <UserLayout>
            <div className="flex justify-end mb-4 gap-3">
                <SearchBar
                    onSearch={(value) => {
                        setSearch(value)
                        setPage(0)
                    }}
                    inputClass="!text-base h-full !bg-white"
                />
                <Button
                    onClick={handleAddWarehouse}
                    className="hidden md:block"
                >
                    Add Warehouse
                </Button>
            </div>

            <Card bodyClsx="!px-0 !py-0 overflow-x-auto">
                <Table
                    page={page}
                    handlePageChange={(newPage) => setPage(newPage)}
                    rows={filteredWarehouses}
                    loading={AppContext.isLoading('list-warehouses')}
                    columns={[
                        {
                            title: 'Name',
                            format: (row) => {
                                const warehouse = row as Warehouse
                                const matched = matchingProducts(
                                    inStockProducts(warehouse),
                                    search
                                )
                                const href =
                                    matched.length > 0
                                        ? `/warehouses/${warehouse.id}?q=${encodeURIComponent(search)}`
                                        : `/warehouses/${warehouse.id}`
                                return (
                                    <span className="hover:text-teal-600 cursor-pointer">
                                        <Link href={href}>{warehouse.name}</Link>
                                    </span>
                                )
                            },
                            sort: (warehouse) => warehouse.name,
                        },
                        {
                            title: 'Products',
                            format: (row) => {
                                const warehouse = row as Warehouse
                                const stocked = inStockProducts(warehouse)
                                const matched = matchingProducts(stocked, search)
                                const count =
                                    matched.length > 0
                                        ? matched.length
                                        : stocked.length
                                return matched.length > 0
                                    ? `${count} ${count === 1 ? 'match' : 'matches'}`
                                    : count
                            },
                            sort: (warehouse) =>
                                inStockProducts(warehouse as Warehouse).length,
                        },
                        {
                            title: 'Units',
                            format: (row) => {
                                const warehouse = row as Warehouse
                                const units = inStockProducts(warehouse).reduce(
                                    (sum, product) => sum + product.stock,
                                    0
                                )
                                return units.toLocaleString()
                            },
                            sort: (warehouse) =>
                                inStockProducts(warehouse as Warehouse).reduce(
                                    (sum, product) => sum + product.stock,
                                    0
                                ),
                        },
                        {
                            title: ' ',
                            bodyClsx: 'w-0',
                            format: (row) => {
                                const warehouse = row as Warehouse
                                return (
                                    <div className="flex">
                                        <Button
                                            style="link"
                                            onClick={() => {
                                                WarehouseContext.setSelectedWarehouse(
                                                    warehouse
                                                )
                                                AppContext.openDialog(
                                                    'transfer-stock-dialog'
                                                )
                                            }}
                                        >
                                            Transfer Stock
                                        </Button>
                                        <Button
                                            style="link"
                                            onClick={() => {
                                                WarehouseContext.setSelectedWarehouse(
                                                    warehouse
                                                )
                                                AppContext.openDialog(
                                                    'add-edit-warehouse-dialog'
                                                )
                                            }}
                                        >
                                            Edit
                                        </Button>
                                        <Button
                                            style="link"
                                            onClick={() => {
                                                WarehouseContext.setSelectedWarehouse(
                                                    warehouse
                                                )
                                                AppContext.openDialog(
                                                    'delete-warehouse-dialog'
                                                )
                                            }}
                                        >
                                            Delete
                                        </Button>
                                    </div>
                                )
                            },
                        },
                    ]}
                />
            </Card>
            <AddEditWarehouseDialog />
            <TransferStockDialog showProductSelect />
            <ActionButton onClick={handleAddWarehouse} />
            <ConfirmDialog
                text={`Are you sure you want to delete this warehouse?`}
                dialogKey="delete-warehouse-dialog"
                onConfirm={async () => {
                    if (!WarehouseContext.selectedWarehouse) return

                    const response = await WarehouseContext.deleteWarehouse(
                        WarehouseContext.selectedWarehouse.id
                    )

                    AppContext.closeDialog()

                    if (!response[0]) {
                        return AppContext.addNotification({
                            title: 'Something went wrong!',
                            type: 'danger',
                        })
                    }

                    AppContext.addNotification({
                        title: 'Warehouse deleted',
                        type: 'success',
                    })
                }}
            />
        </UserLayout>
    )
}

const WarehousesPage = () => {
    return (
        <WarehouseContextProvider>
            <ProductContextProvider>
                <WarehousesPageContent />
            </ProductContextProvider>
        </WarehouseContextProvider>
    )
}

export default WarehousesPage
