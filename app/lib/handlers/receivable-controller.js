const ReceivablesModule = require('../modules/receivables-module')
const { ReceivablesView, ReceivableView } = require('../views/receivable-view')

module.exports.listReceivables = async (req) => {
    const receivablesRes = await ReceivablesModule.listReceivables()

    if (receivablesRes[0] !== 200) {
        return Response.json(receivablesRes[1], { status: receivablesRes[0] })
    }

    return Response.json(
        { receivables: ReceivablesView(receivablesRes[1]) },
        { status: 200 }
    )
}

module.exports.createReceivable = async (req) => {
    const userId = req.con._id
    const response = await ReceivablesModule.createReceivable({
        ...req.body,
        user: userId,
    })

    if (response[0] !== 201) {
        return Response.json(response[1], { status: response[0] })
    }

    return Response.json({ receivable: ReceivableView(response[1]) }, { status: 201 })
}

module.exports.updateReceivable = async (req) => {
    const { receivableId } = req.params
    const response = await ReceivablesModule.updateReceivable(
        receivableId,
        req.body
    )

    if (response[0] !== 200) {
        return Response.json(response[1], { status: response[0] })
    }

    return Response.json({ receivable: ReceivableView(response[1]) }, { status: 200 })
}

module.exports.deleteReceivable = async (req) => {
    const { receivableId } = req.params
    const response = await ReceivablesModule.deleteReceivable(receivableId)
    if (response[1] === undefined) {
        return new Response(null, { status: response[0] })
    }
    return Response.json(response[1], { status: response[0] })
}
