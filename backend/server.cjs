'use strict'
const http = require('node:http')
const openStore = require('../database/store.cjs')
const createAuth = require('../security/auth.cjs')
const supplierRoutes = require('./suppliers.cjs')
const loadAssets = require('./assets.cjs')
const { model } = require('../shared/risk.mjs')
const { check } = model()
module.exports = function start() {
  const testing = process.argv.includes('--test'),
    reset = process.argv.includes('--reset-passwords')
  const port = testing ? 0 : Number(process.env.PORT || 4040)

  const store = openStore({ testing, empty: !testing && process.argv.includes('--empty') })
  const { authenticate, credentials } = createAuth(store, reset)
  const assets = loadAssets()
  let origin
  const app = http.createServer(async (req, res) => {
    const send = (code, body, type = 'application/json; charset=utf-8') => {
      res.writeHead(code, {
        'Content-Type': type,
        'Cache-Control': type === 'image/webp' ? 'private,max-age=3600' : 'no-store',
        'X-Content-Type-Options': 'nosniff',
        'Referrer-Policy': 'no-referrer',
        'Content-Security-Policy':
          "default-src 'self'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; object-src 'none'; base-uri 'none'; form-action 'self'",
      })
      res.end(type.startsWith('application/json') ? JSON.stringify(body) : body)
    }
    try {
      check('http://' + req.headers.host === origin, 'Use ' + origin, 403)
      const path = req.url
      if (req.method === 'GET' && assets.has(path)) {
        const [type, data] = assets.get(path)
        return send(200, data, type)
      }
      check(path.startsWith('/api/'), 'Not found.', 404)
      let body = {}
      if (req.method === 'POST') {
        check(
          req.headers.origin === origin && req.headers['content-type'] === 'application/json',
          'Invalid request origin or content type.',
          403,
        )
        let raw = '',
          size = 0
        req.setEncoding('utf8')
        for await (const chunk of req) {
          size += chunk.length
          check(size <= 16000, 'Request too large.', 413)
          raw += chunk
        }
        try {
          body = JSON.parse(raw)
        } catch {
          check(false, 'Invalid JSON.')
        }
        check(body && typeof body === 'object' && !Array.isArray(body))
      } else check(req.method === 'GET', 'Unsupported method.', 405)
      const route = req.method + ' ' + path

      const session = authenticate(req, res, route, body, send)
      if (session) supplierRoutes(store, route, path, body, session, send)
    } catch (e) {
      const expected = Number.isInteger(e.code) && e.code >= 400 && e.code < 500
      if (!expected) console.error(e)
      if (!res.headersSent)
        send(expected ? e.code : 500, {
          error: expected ? e.message : 'Unable to process request.',
        })
    }
  })
  app.listen(port, '127.0.0.1', async () => {
    origin = 'http://127.0.0.1:' + app.address().port
    if (testing) {
      try {
        await require('../tests/smoke.cjs')(origin, credentials, model)
      } catch (e) {
        console.error(e)
        process.exitCode = 1
      } finally {
        app.close()
        store.close()
      }
      return
    }
    console.log('\nNemesis Automobiles  /  Open ' + origin + '\n')
    if (Object.keys(credentials).length) {
      console.log('Keep these local passwords private. They are displayed only once.')
      for (const [role, pass] of Object.entries(credentials)) console.log(role.padEnd(10), pass)
    }
    console.log(
      '\nStop with Ctrl+C. To regenerate both passwords, stop the app and run node NemesisPulse.cjs --reset-passwords',
    )
  })
}
