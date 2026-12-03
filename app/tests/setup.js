const { dbConnect, truncateAll } = require('../db')

const setup = () => {
    before(async () => {
        await dbConnect()
    })

    beforeEach(async () => {
        await truncateAll()
    })
}

module.exports = setup
