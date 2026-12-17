'use strict'
const crypto = require('node:crypto')
const { model } = require('../shared/risk.mjs')
const { check } = model()
const random = () => crypto.randomBytes(32).toString('base64url')
const hash = (p, s) =>
  crypto.scryptSync(p, s, 32, { N: 131072, r: 8, p: 1, maxmem: 192 * 1024 * 1024 })

module.exports = function createAuth({ sql, transaction }, reset) {
  const credentials = {}
  transaction(() => {
    for (const role of ['manager', 'admin']) {
      if (!reset && sql('SELECT role FROM users WHERE role=?').get(role)) continue
      let pass = random().slice(0, 18),
        salt = random()
      sql('INSERT OR REPLACE INTO users(role,salt,digest) VALUES(?,?,?)').run(
        role,
        salt,
        hash(pass, salt).toString('hex'),
      )
      credentials[role] = pass
    }
  })
  const sessions = new Map(),
    attempts = new Map(),
    invites = new Map()

  // Only authenticated requests continue to supplier routes.
  function authenticate(req, res, route, body, send) {
    const token = (req.headers.cookie || '').match(/(?:^|;\s*)apex=([A-Za-z0-9_-]+)/)?.[1]
    const now = Date.now()
    for (const [k, s] of sessions) if (now >= s.until) sessions.delete(k)
    if (route === 'POST /api/login' || route === 'POST /api/signup') {
      const signup = route === 'POST /api/signup',
        member = signup || body.role === 'member'
      const role = member ? 'manager' : body.role,
        password = body.password
      check(
        ['admin', 'manager'].includes(role) &&
          typeof password === 'string' &&
          password.length <= 160,
        'Invalid sign-in.',
        401,
      )
      const email = member && typeof body.email === 'string' ? body.email.trim().toLowerCase() : ''
      if (member)
        check(
          email.length <= 100 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email),
          'Enter your work email.',
        )
      const account = member ? 'manager:' + email : role
      const bucket = member ? 'invited' : role
      const recent = (attempts.get(bucket) || []).filter((t) => now - t < 60000)
      check(recent.length < 6, 'Too many attempts. Wait one minute.', 429)
      recent.push(now)
      attempts.set(bucket, recent)
      const u = sql('SELECT * FROM users WHERE role=?').get(account)
      if (signup) {
        const code = String(body.invite || '').trim()
        check(invites.get(code) > now, 'Invitation is invalid or expired.', 403)
        check(password.length >= 12, 'Use at least 12 characters.')
        check(!u, 'Account exists. Select Invited manager to sign in.', 409)
        const salt = random()
        sql('INSERT INTO users(role,salt,digest) VALUES(?,?,?)').run(
          account,
          salt,
          hash(password, salt).toString('hex'),
        )
        invites.delete(code)
      } else {
        const computed = hash(password, u?.salt || random())
        check(
          u && crypto.timingSafeEqual(computed, Buffer.from(u.digest, 'hex')),
          'Invalid sign-in.',
          401,
        )
      }
      attempts.delete(bucket)
      sessions.delete(token)
      const key = random()
      sessions.set(key, { role, account, until: now + 8 * 3600000 })
      res.setHeader('Set-Cookie', `apex=${key}; HttpOnly; SameSite=Strict; Path=/; Max-Age=28800`)
      return send(200, { role })
    }
    if (route === 'POST /api/logout') {
      sessions.delete(token)
      res.setHeader('Set-Cookie', 'apex=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0')
      return send(200, { ok: true })
    }
    const role = sessions.get(token)?.role
    if (route === 'GET /api/session') return send(200, { active: !!role })
    check(role, 'Sign in again to continue.', 401)
    if (route === 'POST /api/invite') {
      check(role === 'admin', 'Administrator access required.', 403)
      for (const [k, v] of invites) if (now >= v) invites.delete(k)
      const code = random().slice(0, 22)
      invites.set(code, now + 15 * 60 * 1000)
      return send(200, { code })
    }

    return sessions.get(token)
  }
  return { authenticate, credentials }
}
