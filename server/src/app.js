const path = require('path')
require('dotenv').config({
    path: path.join(__dirname, '../../.env'),
    quiet: true,
})

const express = require('express')
const cookieParser = require('cookie-parser')
const logger = require('morgan')
const cors = require('cors')
const helmet = require('helmet')

const Routes = require('./routes')
const { dbConnect } = require('./lib/db')
const crons = require('./lib/crons')

const app = express()
app.db = dbConnect()

app.use(helmet())
app.use(logger('dev'))
app.use(
    cors({
        origin: process.env.CORS_ORIGIN || 'http://localhost:3002',
    })
)
app.use(express.json())
app.use(express.urlencoded({ extended: false }))
app.use(cookieParser())

app.use('/', Routes)

app.use(function (req, res) {
    return res.status(404).json({ message: 'Route does not exist.' })
})

crons()

module.exports = app
