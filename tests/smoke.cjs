'use strict'
module.exports = async function smoke(origin, credentials, model) {
  const assert = require('node:assert/strict')
  let cookie = ''
  async function call(path, body, code = 200, from = origin) {
    const res = await fetch(origin + '/api/' + path, {
      method: body ? 'POST' : 'GET',
      headers: { origin: from, cookie, 'Content-Type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined,
    })
    const data = await res.json()
    assert.equal(res.status, code, path + ' ' + res.status + ' ' + (data.error || ''))
    if (res.headers.get('set-cookie')) cookie = res.headers.get('set-cookie').split(';')[0]
    return data
  }
  const login = (role) => call('login', { role, password: credentials[role] })
  assert.equal((await call('session')).active, false)
  await call('portfolio', null, 401)
  await call('login', { role: 'admin', password: 'wrong' }, 401)
  await login('admin')
  assert.equal((await call('session')).active, true)
  await call('audit')
  const { code } = await call('invite', {})
  const join = {
    email: 'trial@example.invalid',
    invite: code,
    password: require('node:crypto').randomBytes(18).toString('hex'),
    role: 'admin',
  }
  await call('signup', { ...join, invite: 'invalid' }, 403)
  assert.equal((await call('signup', join)).role, 'manager')
  await call('invite', {}, 403)
  await call('audit', null, 403)
  await call('signup', { ...join, email: 'second@example.invalid' }, 403)
  await call('logout', {})
  await call('login', { role: 'member', email: join.email, password: join.password })
  await call('audit', null, 403)
  await login('admin')
  const s = require('../database/seed.cjs')(0)
  s.reg = 'TEST-4040'
  await call('review', { action: 'save', data: s }, 403, 'http://example.invalid')
  await call('review', { action: 'save', data: { ...s, products: ['bad'] } }, 400)
  const { id } = await call('review', { action: 'save', data: s })
  const rows = (await call('portfolio')).rows
  assert.ok(rows.find((x) => x.id === id).products.includes('brake'))
  for (const p of model().products) assert.ok(rows.some((x) => x.products.includes(p.id)))
  await call('review', { action: 'save', data: s }, 409)
  const decide = (action, version, code = 200) =>
    call('review', { id, action, version, note: 'Reviewed for test.' }, code)
  await decide('Approved', 1, 403)
  await login('manager')
  await call('audit', null, 403)
  await decide('Approved', 1, 409)
  await decide('Documents requested', 1)
  s.cert = 'Verified'
  s.expiry = model().day(365)
  await call('review', { id, action: 'save', version: 2, data: s })
  await decide('Approved', 2, 409)
  await decide('Approved', 3)
  const history = await call('history/' + id)
  assert.equal(history.length, 4)
  assert.equal(history[0].record.risk.score, 8)
  assert.equal(history[0].record.status, 'Approved')
  await decide('Rejected', 4, 409)
  s.gst = 'Missing'
  await call('review', { id, action: 'save', version: 4, data: s })
  await decide('Rejected', 5)
  await call('logout', {})
  assert.equal((await call('session')).active, false)
  await call('portfolio', null, 401)
  console.log('Apex API smoke test passed. No project records changed.')
}
