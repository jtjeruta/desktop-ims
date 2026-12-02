import dayjs from '../lib/dayjs'

export const formatDate = (date: number, showTime?: boolean) =>
    dayjs(date * 1000).format(`MMM DD, YYYY ${showTime ? 'hh:mm A' : ''}`)
