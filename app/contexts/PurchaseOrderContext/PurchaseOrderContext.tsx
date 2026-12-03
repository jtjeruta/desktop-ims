import React, { useMemo, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import dayjs from '../../lib/dayjs'
import * as PurchaseOrdersAPI from '../../apis/PurchaseOrderAPI'
import { useAppContext } from '../AppContext/AppContext'
import * as Types from './types'

const purchaseOrdersQueryKey = ['purchase-orders'] as const

async function fetchPurchaseOrders() {
    const response = await PurchaseOrdersAPI.listPurchaseOrders()
    if (!response[0]) throw new Error('Failed to list purchase orders')
    return response[1]
}

const PurchaseOrderContext = React.createContext<Types.Context | any>({})

const PurchaseOrderContextProvider: React.FC<{ children: React.ReactNode }> = ({
    children,
}) => {
    const AppContext = useAppContext()
    const queryClient = useQueryClient()
    const ordersQuery = useQuery({
        queryKey: purchaseOrdersQueryKey,
        queryFn: fetchPurchaseOrders,
    })
    const orders = ordersQuery.data ?? null
    const [selectedOrder, setSelectedOrder] =
        useState<Types.PurchaseOrder | null>(null)
    const [draftOrder, setDraftOrder] = useState<Types.DraftPurchaseOrder>({
        products: [],
        vendor: null,
        total: 0,
        remarks: null,
        orderDate: dayjs().unix(),
        invoiceNumber: null,
    })

    const createOrder: Types.CreatePurchaseOrder = async (purchaseOrderDoc) => {
        const key = 'add-purchase-order'

        AppContext.addLoading(key)
        const response = await PurchaseOrdersAPI.createPurchaseOrder(
            purchaseOrderDoc
        )
        AppContext.removeLoading(key)

        if (!response[0]) {
            AppContext.addNotification({
                title: 'Something went wrong.',
                type: 'danger',
                body: 'Please try again later',
            })
            return [false, response[1].data]
        }

        AppContext.addNotification({
            title: 'Order created!',
            type: 'success',
        })

        queryClient.invalidateQueries({ queryKey: purchaseOrdersQueryKey })
        return [true, response[1]]
    }

    const updateOrder: Types.UpdatePurchaseOrder = async (
        id,
        purchaseOrderDoc
    ) => {
        const key = 'update-purchase-order'

        AppContext.addLoading(key)
        const response = await PurchaseOrdersAPI.updatePurchaseOrder(
            id,
            purchaseOrderDoc
        )
        AppContext.removeLoading(key)

        if (!response[0]) {
            AppContext.addNotification({
                title: 'Something went wrong.',
                type: 'danger',
                body: 'Please try again later',
            })
            return [false, response[1].data]
        }

        queryClient.invalidateQueries({ queryKey: purchaseOrdersQueryKey })

        if (id === selectedOrder?.id) {
            setSelectedOrder(response[1])
        }

        AppContext.addNotification({
            title: 'Order updated!',
            type: 'success',
        })

        return [true, response[1]]
    }

    const listOrders: Types.ListPurchaseOrders = async () => {
        try {
            const data = await queryClient.fetchQuery({
                queryKey: purchaseOrdersQueryKey,
                queryFn: fetchPurchaseOrders,
            })
            return [true, data]
        } catch {
            return [false, 'Failed to list purchase orders']
        }
    }

    const getOrder: Types.GetPurchaseOrder = async (id) => {
        const key = 'get-purchase-order'

        AppContext.addLoading(key)
        const response = await PurchaseOrdersAPI.getPurchaseOrder(id)
        AppContext.removeLoading(key)

        if (!response[0]) {
            return response
        }

        setSelectedOrder(response[1])
        return response
    }

    const deleteOrder: Types.DeletePurchaseOrder = async (id) => {
        const key = 'delete-purchase-order'

        AppContext.addLoading(key)
        const response = await PurchaseOrdersAPI.deletePurchaseOrder(id)
        AppContext.removeLoading(key)

        if (response[0]) {
            queryClient.invalidateQueries({ queryKey: purchaseOrdersQueryKey })
        }
        return response
    }

    const value: Types.Context = useMemo(
        () => ({
            orders,
            ordersLoading: ordersQuery.isPending,
            ordersError: ordersQuery.isError,
            selectedOrder,
            draftOrder,
            createOrder,
            updateOrder,
            listOrders,
            getOrder,
            setSelectedOrder,
            setDraftOrder,
            deleteOrder,
        }),
        [orders, ordersQuery.isPending, ordersQuery.isError, selectedOrder, draftOrder]
    )

    return (
        <PurchaseOrderContext.Provider value={value}>
            {children}
        </PurchaseOrderContext.Provider>
    )
}

const usePurchaseOrderContext = () =>
    React.useContext<Types.Context>(PurchaseOrderContext)

export {
    PurchaseOrderContext,
    PurchaseOrderContextProvider,
    usePurchaseOrderContext,
}
