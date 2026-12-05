const request = require('./client')

module.exports.login = (user = {}) => {
    return request()
        .post('/api/v1/auth/login')
        .send(user)
        .then((res) => res.body)
}
