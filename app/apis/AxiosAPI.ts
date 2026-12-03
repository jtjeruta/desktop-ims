import axios from 'axios'
import Cookie from 'js-cookie'
import { COOKIES } from '../constants'

const Axios = () =>
    axios.create({
        baseURL: '',
        headers: {
            Authorization: Cookie.get(COOKIES.SERVER_TOKEN) || '',
            'Content-Type': 'application/json',
        },
    })

export default Axios
