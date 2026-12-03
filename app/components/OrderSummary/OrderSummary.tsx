import { FC, useLayoutEffect } from 'react'
import { FormProvider, useForm } from 'react-hook-form'
import dayjs from '../../lib/dayjs'
import Card from '../Card/Card'
import { formatCurrency } from '../../utils'
import Button from '../Button/Button'
import TextField from '../TextField/TextField'

type Props = {
    total: number
    disabled?: boolean
    loading?: boolean
    orderDate: number | null
    invoiceNumber: string | null
    showDeleteButton?: boolean
    onSubmit: () => void
    onChange: (date: number, invoiceNumber: string) => void
    onDelete: () => void
}

const OrderSummary: FC<Props> = (props) => {
    const methods = useForm()

    // set on change
    useLayoutEffect(() => {
        const subscription = methods.watch((data) => {
            const date = dayjs(data.date, 'YYYY-MM-DD').unix()
            props.onChange(date, data.invoiceNumber)
        })
        return () => subscription.unsubscribe()
    }, [methods, props])

    // set defaults
    useLayoutEffect(() => {
        if (props.orderDate && props.orderDate !== methods.getValues('date')) {
            const currentDate = props.orderDate * 1000
            methods.setValue('date', dayjs(currentDate).format('YYYY-MM-DD'))
        }

        if (props.invoiceNumber != methods.getValues('invoiceNumber')) {
            methods.setValue('invoiceNumber', props.invoiceNumber)
        }
    }, [methods, props.orderDate, props.invoiceNumber])

    return (
        <Card cardClsx="w-full md:w-1/3 h-full" bodyClsx="h-full">
            <div className="flex flex-col justify-center h-full">
                <FormProvider {...methods}>
                    <form>
                        <TextField name="date" label="Order Date" type="date" />
                        <TextField name="invoiceNumber" label="Invoice #" />
                    </form>
                </FormProvider>
                <div className="flex justify-between text-lg mb-5">
                    <b>TOTAL: {formatCurrency(props.total)}</b>
                </div>
                <Button
                    className="text-lg w-full mb-3"
                    disabled={props.disabled}
                    loading={props.loading}
                    onClick={props.onSubmit}
                >
                    Save Order
                </Button>
                {props.showDeleteButton && (
                    <Button
                        color="secondary"
                        className="text-lg w-full"
                        disabled={props.disabled}
                        loading={props.loading}
                        onClick={props.onDelete}
                    >
                        Delete Order
                    </Button>
                )}
            </div>
        </Card>
    )
}

export default OrderSummary
