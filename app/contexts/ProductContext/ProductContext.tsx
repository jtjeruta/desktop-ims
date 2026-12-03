import React, { useMemo, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import * as ProductsAPI from '../../apis/ProductAPI'
import * as VariantsAPI from '../../apis/VariantAPI'
import {
    invalidateCatalog,
    productsQueryKey,
} from '../../lib/catalog-query'
import { useAppContext } from '../AppContext/AppContext'
import * as Types from './types'

const ProductContext = React.createContext<Types.Context | any>({})

async function fetchProducts() {
    const response = await ProductsAPI.listProducts()
    if (!response[0]) throw new Error('Failed to list products')
    return response[1]
}

const ProductContextProvider: React.FC<{ children: React.ReactNode }> = ({
    children,
}) => {
    const AppContext = useAppContext()
    const queryClient = useQueryClient()
    const productsQuery = useQuery({
        queryKey: productsQueryKey,
        queryFn: fetchProducts,
    })
    const [product, setProduct] = useState<Types.Product | null>(null)
    const [variantToDelete, setVariantToDelete] =
        useState<Types.Variant | null>(null)

    const products = productsQuery.data ?? null

    const setProducts: Types.Context['setProducts'] = (value) => {
        queryClient.setQueryData<Types.Product[] | null>(
            productsQueryKey,
            (current) => {
                const prev = current ?? null
                return typeof value === 'function' ? value(prev) : value
            }
        )
    }

    const listProducts: Types.ListProducts = async () => {
        try {
            const data = await queryClient.fetchQuery({
                queryKey: productsQueryKey,
                queryFn: fetchProducts,
            })
            return [true, data]
        } catch {
            return [false, 'Failed to list products']
        }
    }

    const createProduct: Types.CreateProduct = async (productDoc) => {
        const key = 'add-product'

        AppContext.addLoading(key)
        const response = await ProductsAPI.createProduct(productDoc)
        AppContext.removeLoading(key)

        if (!response[0]) {
            return [false, response[1].data]
        }

        invalidateCatalog(queryClient)
        return [true, response[1]]
    }

    const updateProduct: Types.UpdateProduct = async (id, productDoc) => {
        const key = 'update-product'

        AppContext.addLoading(key)
        const response = await ProductsAPI.updateProduct(id, productDoc)
        AppContext.removeLoading(key)

        if (!response[0]) {
            return [false, response[1].data]
        }

        if (id === product?.id) {
            setProduct(response[1])
        }

        invalidateCatalog(queryClient)
        return [true, response[1]]
    }

    const getProduct: Types.GetProduct = async (id) => {
        const key = 'get-product'

        AppContext.addLoading(key)
        const response = await ProductsAPI.getProduct(id)
        AppContext.removeLoading(key)

        if (!response[0]) return response

        setProduct(response[1])
        return response
    }

    const createVariant: Types.CreateVariant = async (
        productId,
        variantDoc
    ) => {
        const key = 'add-variant'

        AppContext.addLoading(key)
        const response = await VariantsAPI.createVariant(productId, variantDoc)
        AppContext.removeLoading(key)

        if (!response[0]) {
            return [false, response[1].data]
        }

        if (productId === product?.id) {
            const variants = [...product.variants, response[1]]
            setProduct({ ...product, variants })
        }

        invalidateCatalog(queryClient)
        return [true, response[1]]
    }

    const deleteVariant: Types.DeleteVariant = async (variantId) => {
        const key = 'delete-variant'

        AppContext.addLoading(key)
        const response = await VariantsAPI.deleteVariant(variantId)
        AppContext.removeLoading(key)

        if (!response[0]) {
            AppContext.addNotification({
                title: 'Something went wrong.',
                type: 'danger',
                body: 'Please try again later',
            })
            return [false, response[1]]
        }

        if (product) {
            const variants = product.variants.filter(
                (variant) => variant.id !== variantId
            )
            setProduct({ ...product, variants })
        }

        invalidateCatalog(queryClient)
        return [true]
    }

    const transferStock: Types.TransferStock = async (productId, doc) => {
        const key = 'transfer-stock'

        AppContext.addLoading(key)
        const response = await ProductsAPI.transferStock(productId, doc)
        AppContext.removeLoading(key)

        if (!response[0]) return response

        if (product?.id === productId) {
            setProduct(response[1])
        }

        invalidateCatalog(queryClient)
        return response
    }

    const value: Types.Context = useMemo(
        () => ({
            createProduct,
            createVariant,
            deleteVariant,
            getProduct,
            listProducts,
            product,
            products,
            productsLoading: productsQuery.isPending,
            productsError: productsQuery.isError,
            setProduct,
            setProducts,
            setVariantToDelete,
            transferStock,
            updateProduct,
            variantToDelete,
        }),
        [products, product, variantToDelete, productsQuery.isPending, productsQuery.isError]
    )

    return (
        <ProductContext.Provider value={value}>
            {children}
        </ProductContext.Provider>
    )
}

const useProductContext = () => React.useContext<Types.Context>(ProductContext)

export { ProductContext, ProductContextProvider, useProductContext }
