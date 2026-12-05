import React, { useMemo, useState } from 'react'
import { AxiosResponse } from 'axios'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import * as WarehousesAPI from '../../apis/WarehouseAPI'
import {
    invalidateCatalog,
    warehousesQueryKey,
} from '../../lib/catalog-query'
import { useAppContext } from '../AppContext/AppContext'
import * as Types from './types'

const WarehouseContext = React.createContext<Types.Context | any>({})

async function fetchWarehouses() {
    const response = await WarehousesAPI.listWarehouses()
    if (!response[0]) throw new Error('Failed to list warehouses')
    return response[1]
}

const WarehouseContextProvider: React.FC<{ children: React.ReactNode }> = ({
    children,
}) => {
    const AppContext = useAppContext()
    const queryClient = useQueryClient()
    const warehousesQuery = useQuery({
        queryKey: warehousesQueryKey,
        queryFn: fetchWarehouses,
    })
    const [selectedWarehouse, setSelectedWarehouse] =
        useState<Types.Warehouse | null>(null)

    const warehouses = warehousesQuery.data ?? null

    const setWarehouses: Types.Context['setWarehouses'] = (value) => {
        queryClient.setQueryData<Types.Warehouse[] | null>(
            warehousesQueryKey,
            (current) => {
                const prev = current ?? null
                return typeof value === 'function' ? value(prev) : value
            }
        )
    }

    const listWarehouses: Types.ListWarehouses = async () => {
        try {
            const data = await queryClient.fetchQuery({
                queryKey: warehousesQueryKey,
                queryFn: fetchWarehouses,
            })
            return [true, data]
        } catch (error) {
            return [false, error as AxiosResponse]
        }
    }

    const createWarehouse: Types.CreateWarehouse = async (warehouseDoc) => {
        const key = 'add-warehouse'

        AppContext.addLoading(key)
        const response = await WarehousesAPI.createWarehouse(warehouseDoc)
        AppContext.removeLoading(key)

        if (!response[0]) {
            AppContext.addNotification({
                title: 'Something went wrong.',
                type: 'danger',
                body: 'Please try again later',
            })
            return [false, response[1].data]
        }

        invalidateCatalog(queryClient)
        return [true, response[1]]
    }

    const updateWarehouse: Types.UpdateWarehouse = async (
        warehouseId,
        warehouseDoc
    ) => {
        const key = 'edit-warehouse'

        AppContext.addLoading(key)
        const response = await WarehousesAPI.updateWarehouse(
            warehouseId,
            warehouseDoc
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

        invalidateCatalog(queryClient)
        return [true, response[1]]
    }

    const deleteWarehouse: Types.DeleteWarehouse = async (id) => {
        const key = 'delete-warehouse'

        AppContext.addLoading(key)
        const response = await WarehousesAPI.deleteWarehouse(id)
        AppContext.removeLoading(key)

        if (!response[0]) return response

        invalidateCatalog(queryClient)
        return response
    }

    const value: Types.Context = useMemo(
        () => ({
            createWarehouse,
            listWarehouses,
            selectedWarehouse,
            setSelectedWarehouse,
            setWarehouses,
            updateWarehouse,
            warehouses,
            warehousesLoading: warehousesQuery.isPending,
            warehousesError: warehousesQuery.isError,
            deleteWarehouse,
        }),
        [
            warehouses,
            selectedWarehouse,
            warehousesQuery.isPending,
            warehousesQuery.isError,
        ]
    )

    return (
        <WarehouseContext.Provider value={value}>
            {children}
        </WarehouseContext.Provider>
    )
}

const useWarehouseContext = () =>
    React.useContext<Types.Context>(WarehouseContext)

export { WarehouseContext, WarehouseContextProvider, useWarehouseContext }
