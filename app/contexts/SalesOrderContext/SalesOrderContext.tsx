import React, { useMemo, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import dayjs from '../../lib/dayjs'
import * as SalesOrdersAPI from '../../apis/SalesOrderAPI'
import { useAppContext } from '../AppContext/AppContext'
import * as Types from './types'

const salesOrdersQueryKey = ['sales-orders'] as const

async function fetchSalesOrders() {
    const response = await SalesOrdersAPI.listSalesOrders()
    if (!response[0]) throw new Error('Failed to list sales orders')
    return response[1]
}

const SalesOrderContext = React.createContext<Types.Context | any>({})

const SalesOrderContextProvider: React.FC<{ children: React.ReactNode }> = ({
    children,
}) => {
    const AppContext = useAppContext()
    const queryClient = useQueryClient()
    const ordersQuery = useQuery({
        queryKey: salesOrdersQueryKey,
        queryFn: fetchSalesOrders,
    })
    const orders = ordersQuery.data ?? null
    const [selectedOrder, setSelectedOrder] = useState<Types.SalesOrder | null>(
        null
    )
    const [draftOrder, setDraftOrder] = useState<Types.DraftSalesOrder>({
        products: [],
        customer: null,
        total: 0,
        remarks: null,
        orderDate: dayjs().unix(),
        invoiceNumber: null,
    })

    const createOrder: Types.CreateSalesOrder = async (salesOrderDoc) => {
        const key = 'add-sales-order'

        AppContext.addLoading(key)
        const response = await SalesOrdersAPI.createSalesOrder(salesOrderDoc)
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

        queryClient.invalidateQueries({ queryKey: salesOrdersQueryKey })
        return [true, response[1]]
    }

    const updateOrder: Types.UpdateSalesOrder = async (id, salesOrderDoc) => {
        const key = 'update-sales-order'

        AppContext.addLoading(key)
        const response = await SalesOrdersAPI.updateSalesOrder(
            id,
            salesOrderDoc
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

        queryClient.invalidateQueries({ queryKey: salesOrdersQueryKey })

        if (id === selectedOrder?.id) {
            setSelectedOrder(response[1])
        }

        AppContext.addNotification({
            title: 'Order updated!',
            type: 'success',
        })

        return [true, response[1]]
    }

    const listOrders: Types.ListSalesOrders = async () => {
        try {
            const data = await queryClient.fetchQuery({
                queryKey: salesOrdersQueryKey,
                queryFn: fetchSalesOrders,
            })
            return [true, data]
        } catch {
            return [false, 'Failed to list sales orders']
        }
    }

    const getOrder: Types.GetSalesOrder = async (id) => {
        const key = 'get-sales-order'

        AppContext.addLoading(key)
        const response = await SalesOrdersAPI.getSalesOrder(id)
        AppContext.removeLoading(key)

        if (!response[0]) return response

        setSelectedOrder(response[1])
        return response
    }

    const deleteOrder: Types.DeleteSalesOrder = async (id) => {
        const key = 'delete-sales-order'

        AppContext.addLoading(key)
        const response = await SalesOrdersAPI.deleteSalesOrder(id)
        AppContext.removeLoading(key)

        if (response[0]) {
            queryClient.invalidateQueries({ queryKey: salesOrdersQueryKey })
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
        <SalesOrderContext.Provider value={value}>
            {children}
        </SalesOrderContext.Provider>
    )
}

const useSalesOrderContext = () =>
    React.useContext<Types.Context>(SalesOrderContext)

export { SalesOrderContext, SalesOrderContextProvider, useSalesOrderContext }
