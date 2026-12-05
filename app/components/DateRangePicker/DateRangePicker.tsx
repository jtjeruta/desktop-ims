import { FC, useLayoutEffect, useState } from 'react'
import clsx from 'clsx'
import dayjs, { Dayjs } from '../../lib/dayjs'
import { useAppContext } from '../../contexts/AppContext/AppContext'
import { FaArrowRight, FaCalendar } from 'react-icons/fa'
import DatePicker from 'react-datepicker'

import 'react-datepicker/dist/react-datepicker.css'
import styled from 'styled-components'
import Button from '../Button/Button'
import Dialog from '../Dialog/Dialog'

const Root = styled.div`
    max-width: min-content;
    overflow: hidden;

    .react-datepicker-wrapper {
        width: 82px;

        input {
            width: 100%;

            &:focus-visible {
                outline: none;
            }
        }
    }

    .react-datepicker {
        border-color: #ece7df;
    }

    .react-datepicker__day--selected,
    .react-datepicker__day--keyboard-selected {
        background-color: #c45c26;
        color: #fff;
    }

    .react-datepicker__day--selected:hover,
    .react-datepicker__day--keyboard-selected:hover {
        background-color: #c45c26;
    }
`
const ranges = {
    Today: {
        start: dayjs().startOf('day'),
        end: dayjs().endOf('day'),
    },
    Yesterday: {
        start: dayjs().subtract(1, 'day').startOf('day'),
        end: dayjs().subtract(1, 'day').endOf('day'),
    },
    'Last 7 Days': {
        start: dayjs().subtract(6, 'day').startOf('day'),
        end: dayjs().endOf('day'),
    },
    'Last 30 Days': {
        start: dayjs().subtract(29, 'day').startOf('day'),
        end: dayjs().endOf('day'),
    },
    'Last 60 Days': {
        start: dayjs().subtract(59, 'day').startOf('day'),
        end: dayjs().endOf('day'),
    },
    'This Month': {
        start: dayjs().startOf('month'),
        end: dayjs().endOf('day'),
    },
    'Last Month': {
        start: dayjs().subtract(1, 'month').startOf('month'),
        end: dayjs().subtract(1, 'month').endOf('month'),
    },
    'Last 2 Months': {
        start: dayjs().subtract(2, 'month').startOf('month'),
        end: dayjs().endOf('day'),
    },
    'This year': {
        start: dayjs().startOf('year'),
        end: dayjs().endOf('day'),
    },
}

type RangeKey = keyof typeof ranges
type Props = {
    defaultStartDate: number
    defaultEndDate: number
    onChange: (startDate: number, endDate: number) => void
}

const DateRangePicker: FC<Props> = (props) => {
    const AppContext = useAppContext()
    const [startDate, setStartDate] = useState<Dayjs>(
        dayjs(props.defaultStartDate * 1000)
    )
    const [endDate, setEndDate] = useState<Dayjs>(
        dayjs(props.defaultEndDate * 1000)
    )
    const handleOnChange = (target: 'start' | 'end') => (date: Date | null) => {
        if (!date) return
        target === 'start' && setStartDate(dayjs(date).startOf('day'))
        target === 'end' && setEndDate(dayjs(date).endOf('day'))
    }
    const handleRangeSelect = (key: RangeKey) => () => {
        setStartDate(ranges[key].start)
        setEndDate(ranges[key].end)
        AppContext.closeDialog()
    }

    useLayoutEffect(() => {
        props.onChange(startDate.unix(), endDate.unix())
    }, [startDate, endDate])

    return (
        <>
            <Root
                className={clsx(
                    'form-control block w-full pl-2 py-2 text-sm font-normal rounded',
                    'text-gray-700 bg-white bg-clip-padding border border-solid border-gray-300',
                    'flex items-center gap-3'
                )}
            >
                <DatePicker
                    maxDate={endDate.toDate()}
                    selected={startDate.toDate()}
                    onChange={handleOnChange('start')}
                    dateFormat="MMM dd, yyyy"
                />
                <FaArrowRight />
                <DatePicker
                    minDate={startDate.toDate()}
                    selected={endDate.toDate()}
                    onChange={handleOnChange('end')}
                    dateFormat="MMM dd, yyyy"
                />
                <Button
                    style="link"
                    color="secondary"
                    onClick={() =>
                        AppContext.openDialog('date-range-picker-dialog')
                    }
                >
                    <FaCalendar />
                </Button>
            </Root>

            <Dialog
                title="Select Range"
                open={AppContext.dialogIsOpen('date-range-picker-dialog')}
                content={
                    <div className="flex flex-col gap-3">
                        {(
                            Object.keys(ranges) as Array<keyof typeof ranges>
                        ).map((key) => (
                            <Button
                                className="text-sm"
                                style="outline"
                                color="secondary"
                                key={key}
                                onClick={handleRangeSelect(key)}
                                disabled={
                                    startDate.isSame(
                                        ranges[key].start,
                                        'day'
                                    ) && endDate.isSame(ranges[key].end, 'day')
                                }
                            >
                                {key}
                            </Button>
                        ))}
                    </div>
                }
                showCancelButton={false}
                showSaveButton={false}
                className="md:w-1/4"
            />
        </>
    )
}

export default DateRangePicker
