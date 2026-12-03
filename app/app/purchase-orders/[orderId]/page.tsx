'use client'

import { useEffect, useLayoutEffect, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useParams, useRouter } from 'next/navigation'
import { invalidateCatalog } from '../../../lib/catalog-query'
import UserLayout from '../../../components/UserLayout/UserLayout'
import {
    PurchaseOrderContextProvider,
    usePurchaseOrderContext,
} from '../../../contexts/PurchaseOrderContext/PurchaseOrderContext'
import Card from '../../../components/Card/Card'
import {
    ProductContextProvider,
    useProductContext,
} from '../../../contexts/ProductContext/ProductContext'
import AddOrderProductDialog from '../../../components/AddOrderProductDialog/AddOrderProductDialog'
import { useAppContext } from '../../../contexts/AppContext/AppContext'
import OrderProductsTable from '../../../components/OrderProductsTable/OrderProductsTable'
import ConfirmDialog from '../../../components/ConfirmDialog/ConfirmDialog'
import { AddEditPurchaseOrderDoc } from '../../../contexts/PurchaseOrderContext/types'
import {
    useVendorContext,
    VendorContextProvider,
} from '../../../contexts/VendorContext/VendorContext'
import OrderRemarksForm from '../../../components/OrderRemarksForm/OrderRemarksForm'
import AddEditVendorFormForPurchaseOrder from '../../../components/AddEditVendorFormForPurchaseOrder/AddEditVendorFormForPurchaseOrder'
import OrderSummary from '../../../components/OrderSummary/OrderSummary'
import {
    useWarehouseContext,
    WarehouseContextProvider,
} from '../../../contexts/WarehouseContext/WarehouseContext'
import Alert from '../../../components/Alert/Alert'

const PurchaseOrderPageContent = () => {
    const AppContext = useAppContext()
    const PurOrdContext = usePurchaseOrderContext()
    const ProductContext = useProductContext()
    const VendorContext = useVendorContext()
    const WarehouseContext = useWarehouseContext()
    const router = useRouter()
    const { orderId: orderIdParam } = useParams<{ orderId: string }>()
    const [selectedProduct, setSelectedProduct] = useState<string | null>(null)
    const [vendorsError, setVendorsError] = useState<string>('')
    const [hasAvailableProducts, setHasAvailableProducts] =
        useState<boolean>(true)
    const isEditPage = ![undefined, 'new', ['']].includes(orderIdParam)

    const queryClient = useQueryClient()
    const submitButtonDisabled =
        AppContext.isLoading('get-purchase-order') ||
        ProductContext.productsLoading ||
        WarehouseContext.warehousesLoading ||
        AppContext.isLoading('list-vendors') ||
        PurOrdContext.draftOrder.products.length <= 0 ||
        VendorContext.vendors === null

    const submitButtonLoading =
        AppContext.isLoading('add-purchase-order') ||
        AppContext.isLoading('update-purchase-order') ||
        AppContext.isLoading('add-vendor') ||
        AppContext.isLoading('update-vendor')

    const onSubmit = async () => {
        if (!VendorContext.draftVendor) return
        const { id: vendorId, ...vendorData } = VendorContext.draftVendor
        const { id: orderId, ...orderData } = PurOrdContext.draftOrder

        const vendorRes = await (vendorId
            ? VendorContext.updateVendor(vendorId, vendorData)
            : VendorContext.createVendor(VendorContext.draftVendor))

        if (!vendorRes[0]) {
            setVendorsError(vendorRes[1].message)
            return
        }

        const data: AddEditPurchaseOrderDoc = {
            products: orderData.products.map((product) => ({
                id: product.id,
                product: product.product.id,
                quantity: product.quantity,
                itemPrice: product.itemPrice,
                warehouse: product.warehouse?.id ?? null,
                variant: product.variant,
            })),
            vendor: vendorRes[1].id,
            remarks: orderData.remarks ?? '',
            orderDate: orderData.orderDate,
            invoiceNumber: orderData.invoiceNumber,
        }

        const purOrdRes = await (orderId
            ? PurOrdContext.updateOrder(orderId, data)
            : PurOrdContext.createOrder(data))

        if (!purOrdRes[0]) return
        if (!orderId) router.push(`/purchase-orders/${purOrdRes[1].id}`)
    }

    useLayoutEffect(() => {
        async function init() {
            if (
                isEditPage &&
                orderIdParam &&
                PurOrdContext.selectedOrder === null
            ) {
                const response = await PurOrdContext.getOrder(orderIdParam)

                if (!response[0] && response[1].status === 404) {
                    return router.replace('/404')
                }

                if (!response[0]) return router.push('/500')

                if (response[0]) {
                    PurOrdContext.setDraftOrder(response[1])
                    response[1].vendor &&
                        VendorContext.setDraftVendor(response[1].vendor)
                }
            }

            if (VendorContext.vendors === null) {
                const response = await VendorContext.listVendors(true)
                if (!response[0]) return router.push('/500')
            }
        }

        init()
    }, [router, PurOrdContext, VendorContext, isEditPage])

    useEffect(() => {
        if (ProductContext.productsError || WarehouseContext.warehousesError) {
            router.push('/500')
        }
    }, [ProductContext.productsError, WarehouseContext.warehousesError])

    useEffect(() => {
        if (!ProductContext.products) return
        setHasAvailableProducts(
            ProductContext.products.some((product) => product.published)
        )
    }, [ProductContext.products])

    useEffect(() => {
        return () => {
            invalidateCatalog(queryClient)
        }
    }, [queryClient])

    return (
        <>
            <UserLayout backButton>
                {!hasAvailableProducts && (
                    <Alert
                        type="warning"
                        title="No products added yet"
                        content="You need to add products before you can create a purchase order."
                        className="mb-3"
                    />
                )}

                <div className="mb-4">
                    <h1>
                        {AppContext.isLoading('get-order') ? (
                            <span className="w-full h-12" />
                        ) : PurOrdContext.selectedOrder ? (
                            `#${PurOrdContext.selectedOrder.id}`
                        ) : (
                            'New Order'
                        )}
                    </h1>
                </div>

                <div className="flex flex-col-reverse md:flex-row gap-3 mb-3">
                    <div className="w-full md:max-w-sm">
                        <Card title="Vendor Details">
                            <AddEditVendorFormForPurchaseOrder
                                error={vendorsError}
                                clearError={() => setVendorsError('')}
                            />
                        </Card>
                    </div>
                    <OrderProductsTable
                        products={PurOrdContext.draftOrder?.products}
                        onAdd={() => {
                            AppContext.openDialog('add-order-product-dialog')
                        }}
                        onDelete={(id) => () => {
                            setSelectedProduct(id)
                            AppContext.openDialog('remove-order-product-dialog')
                        }}
                    />
                </div>
                <div className="flex flex-col md:flex-row gap-3">
                    <OrderRemarksForm
                        remarks={PurOrdContext.draftOrder?.remarks}
                        onChange={(remarks: string) => {
                            PurOrdContext.setDraftOrder((prev) => ({
                                ...prev,
                                remarks: remarks,
                            }))
                        }}
                    />
                    <OrderSummary
                        total={PurOrdContext.draftOrder.total}
                        onSubmit={onSubmit}
                        loading={submitButtonLoading}
                        onChange={(
                            orderDate: number,
                            invoiceNumber: string
                        ) => {
                            PurOrdContext.setDraftOrder((prev) => ({
                                ...prev,
                                orderDate,
                                invoiceNumber,
                            }))
                        }}
                        orderDate={PurOrdContext.draftOrder.orderDate}
                        invoiceNumber={PurOrdContext.draftOrder.invoiceNumber}
                        showDeleteButton={!!PurOrdContext.selectedOrder}
                        onDelete={() =>
                            AppContext.openDialog('remove-order-dialog')
                        }
                        disabled={submitButtonDisabled}
                    />
                </div>
            </UserLayout>

            <AddOrderProductDialog type="purchase" />
            <ConfirmDialog
                text={`Remove product?`}
                dialogKey="remove-order-product-dialog"
                onConfirm={() => {
                    PurOrdContext.setDraftOrder((prev) => {
                        const products = prev.products.filter(
                            (p) => p.id !== selectedProduct
                        )

                        return {
                            ...prev,
                            products,
                            total: products.reduce(
                                (acc, p) => acc + p.totalPrice,
                                0
                            ),
                        }
                    })
                    AppContext.closeDialog()
                }}
            />

            <ConfirmDialog
                text={`Are you sure you want to delete this order?`}
                dialogKey="remove-order-dialog"
                onConfirm={async () => {
                    if (!PurOrdContext.selectedOrder) return

                    const response = await PurOrdContext.deleteOrder(
                        PurOrdContext.selectedOrder.id
                    )

                    AppContext.closeDialog()

                    if (!response[0]) {
                        return AppContext.addNotification({
                            title: 'Something went wrong!',
                            type: 'danger',
                        })
                    }

                    AppContext.addNotification({
                        title: 'Order deleted',
                        type: 'success',
                    })
                    router.push('/purchase-orders')
                }}
            />
        </>
    )
}

const PurchaseOrderPage = () => (
    <ProductContextProvider>
        <VendorContextProvider>
            <WarehouseContextProvider>
                <PurchaseOrderContextProvider>
                    <PurchaseOrderPageContent />
                </PurchaseOrderContextProvider>
            </WarehouseContextProvider>
        </VendorContextProvider>
    </ProductContextProvider>
)

export default PurchaseOrderPage
