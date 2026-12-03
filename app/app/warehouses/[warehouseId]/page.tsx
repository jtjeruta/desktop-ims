'use client'

import { useLayoutEffect, useState } from 'react'
import Link from 'next/link'
import { useParams, useRouter } from 'next/navigation'
import Button from '../../../components/Button/Button'
import Card from '../../../components/Card/Card'
import SearchBar from '../../../components/SearchBar/SearchBar'
import Table from '../../../components/Table/Table'
import TransferStockDialog from '../../../components/TransferStockDialog/TransferStockDialog'
import UserLayout from '../../../components/UserLayout/UserLayout'
import { useAppContext } from '../../../contexts/AppContext/AppContext'
import {
    ProductContextProvider,
    useProductContext,
} from '../../../contexts/ProductContext/ProductContext'
import {
    WarehouseContextProvider,
    useWarehouseContext,
} from '../../../contexts/WarehouseContext/WarehouseContext'
import { WarehouseProduct } from '../../../contexts/WarehouseContext/types'
import { escapeRegExp } from '../../../utils'

const WarehouseStockPageContent = () => {
    const AppContext = useAppContext()
    const WarehouseContext = useWarehouseContext()
    const ProductContext = useProductContext()
    const router = useRouter()
    const { warehouseId } = useParams<{ warehouseId: string }>()
    const [search, setSearch] = useState('')
    const [queryReady, setQueryReady] = useState(false)
    const [page, setPage] = useState(0)

    const warehouse = (WarehouseContext.warehouses || []).find(
        (item) => item.id === warehouseId
    )
    const inStock = (warehouse?.products || []).filter(
        (product) => product.stock > 0
    )
    const units = inStock.reduce((sum, product) => sum + product.stock, 0)
    const rows = inStock.filter(
        (product) =>
            !search.trim() ||
            new RegExp(escapeRegExp(search), 'i').test(product.source.name)
    )

    useLayoutEffect(() => {
        const query = new URLSearchParams(window.location.search).get('q') ?? ''
        setSearch(query)
        setQueryReady(true)

        if (!warehouseId) return
        let cancelled = false

        async function init() {
            const [warehouseRes, productRes] = await Promise.all([
                WarehouseContext.listWarehouses(),
                ProductContext.listProducts(),
            ])

            if (cancelled) return
            if (!warehouseRes[0] || !productRes[0]) return router.push('/500')

            const found = warehouseRes[1].find((item) => item.id === warehouseId)
            if (!found) router.replace('/404')
        }

        init()
        return () => {
            cancelled = true
        }
    }, [warehouseId])

    return (
        <UserLayout backButton>
            <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
                <div>
                    <h1 className="text-3xl font-semibold tracking-tight text-slate-900">
                        {warehouse?.name || 'Warehouse'}
                    </h1>
                    {warehouse && (
                        <p className="mt-1 text-sm text-gray-500">
                            {inStock.length.toLocaleString()} products ·{' '}
                            {units.toLocaleString()} units
                        </p>
                    )}
                </div>
                <div className="flex gap-3">
                    {queryReady && (
                        <SearchBar
                            placeholder="Search products..."
                            defaultValue={search}
                            onSearch={(value) => {
                                setSearch(value)
                                setPage(0)
                            }}
                            inputClass="!text-base h-full !bg-white"
                        />
                    )}
                    <Button
                        className="hidden md:block"
                        disabled={!warehouse}
                        onClick={() => {
                            if (!warehouse) return
                            WarehouseContext.setSelectedWarehouse(warehouse)
                            AppContext.openDialog('transfer-stock-dialog')
                        }}
                    >
                        Transfer Stock
                    </Button>
                </div>
            </div>

            <Card bodyClsx="!px-0 !py-0 overflow-x-auto">
                <Table
                    page={page}
                    handlePageChange={(newPage) => setPage(newPage)}
                    rows={rows.map((product) => ({
                        ...product,
                        id: product.source.id,
                    }))}
                    loading={
                        !warehouse && AppContext.isLoading('list-warehouses')
                    }
                    columns={[
                        {
                            title: 'Product',
                            format: (row) => {
                                const product = row as WarehouseProduct
                                return (
                                    <span className="hover:text-teal-600 cursor-pointer">
                                        <Link
                                            href={`/inventory/${product.source.id}`}
                                        >
                                            {product.source.name}
                                        </Link>
                                    </span>
                                )
                            },
                            sort: (product) => product.source.name,
                        },
                        {
                            title: 'Stock',
                            format: (row) => {
                                const product = row as WarehouseProduct
                                return product.stock.toLocaleString()
                            },
                            sort: (product) => product.stock,
                        },
                    ]}
                />
            </Card>
            <TransferStockDialog showProductSelect />
        </UserLayout>
    )
}

const WarehouseStockPage = () => {
    return (
        <WarehouseContextProvider>
            <ProductContextProvider>
                <WarehouseStockPageContent />
            </ProductContextProvider>
        </WarehouseContextProvider>
    )
}

export default WarehouseStockPage
