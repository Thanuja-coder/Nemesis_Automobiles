'use strict'
const fs = require('node:fs')
const path = require('node:path')

// Whitelist browser assets. Never resolve a URL against the project root.
const files = [
  'frontend/accounts.mjs',
  'frontend/app.mjs',
  'frontend/assets/gt.webp',
  'frontend/assets/nemesis.svg',
  'frontend/index.html',
  'frontend/reports.mjs',
  'frontend/styles/dashboard.css',
  'frontend/styles/explorer.css',
  'frontend/styles/showroom.css',
  'frontend/ui.mjs',
  'frontend/vehicle/camera.mjs',
  'frontend/vehicle/explorer.mjs',
  'frontend/vehicle/geometry.mjs',
  'frontend/vehicle/projection.mjs',
  'frontend/vehicle/showroom.mjs',
  'frontend/vehicle/webgl.mjs',
  'shared/risk.mjs',
]
const types = {
  '.html': 'text/html; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
}
module.exports = function loadAssets() {
  return new Map(
    files.map((file) => [
      file === 'frontend/index.html' ? '/' : '/' + file,
      [types[path.extname(file)], fs.readFileSync(path.join(__dirname, '..', file))],
    ]),
  )
}
