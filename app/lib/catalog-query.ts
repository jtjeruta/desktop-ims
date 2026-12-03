import { QueryClient } from '@tanstack/react-query'

export const productsQueryKey = ['products'] as const
export const warehousesQueryKey = ['warehouses'] as const

export function invalidateCatalog(queryClient: QueryClient) {
    return Promise.all([
        queryClient.invalidateQueries({ queryKey: productsQueryKey }),
        queryClient.invalidateQueries({ queryKey: warehousesQueryKey }),
    ])
}
