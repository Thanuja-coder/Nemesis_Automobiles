'use strict'
const { model } = require('../shared/risk.mjs')
const { assess, transition, check, day, supplied } = model()

module.exports = function supplierRoutes(
  { transaction, sweep, rows, persist, sql },
  route,
  path,
  body,
  { role, account },
  send,
) {
  transaction(sweep)
  if (route === 'GET /api/portfolio')
    return send(200, {
      role,
      today: day(),
      rows: rows().map((s) => ({ ...s, products: supplied(s), risk: assess(s) })),
    })
  if (route === 'GET /api/audit') {
    check(role === 'admin', 'Administrator access required.', 403)
    return send(
      200,
      sql('SELECT id,at,snapshot FROM history ORDER BY id DESC')
        .all()
        .map((e) => ({ id: e.id, at: e.at, record: JSON.parse(e.snapshot) })),
    )
  }
  if (/^GET \/api\/history\/\d+$/.test(route)) {
    const id = Number(path.split('/').pop())
    return send(
      200,
      sql('SELECT at,snapshot FROM history WHERE sid=? ORDER BY id DESC')
        .all(id)
        .map((e) => ({ at: e.at, record: JSON.parse(e.snapshot) })),
    )
  }
  if (route === 'POST /api/review') {
    const id = transaction(() => {
      let old
      if (body.id != null) {
        check(Number.isSafeInteger(body.id) && body.id > 0)
        const r = sql('SELECT data FROM suppliers WHERE id=?').get(body.id)
        check(r, 'Supplier not found.', 404)
        old = { ...JSON.parse(r.data), id: body.id }
      }
      return persist({ ...transition(old, body, role), actor: account })
    })
    return send(200, { id })
  }
  send(404, { error: 'Unknown endpoint.' })
}
