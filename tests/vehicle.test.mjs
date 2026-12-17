import test from 'node:test'
import assert from 'node:assert/strict'
import { geometry } from '../frontend/vehicle/geometry.mjs'
import { model } from '../shared/risk.mjs'
import loadAssets from '../backend/assets.cjs'

for (const [view, parts] of Object.entries(model().groups)) {
  test(view + ' has a selectable mesh for every catalogue entry', () => {
    const mesh = geometry(view)
    assert.deepEqual(new Set(mesh.map((node) => node.id)), new Set(parts.map(([id]) => id)))
    for (const node of mesh) {
      assert.ok(node.coords.length > 0 && node.coords.every(Number.isFinite))
      assert.ok(node.faces.length > 0 && node.faces.every((i) => i < node.coords.length / 10))
    }
  })
}

test('the browser receives only UI files and the shared rules', () => {
  const assets = loadAssets()
  assert.ok(assets.has('/'))
  for (const [url, [, bytes]] of assets) {
    assert.ok(url === '/' || url.startsWith('/frontend/') || url === '/shared/risk.mjs')
    assert.ok(bytes.length)
    if (url.endsWith('.mjs')) {
      for (const [, path] of bytes.toString().matchAll(/from ['"]([.][^'"]+)['"]/g)) {
        assert.ok(assets.has(new URL(path, 'http://localhost' + url).pathname), path)
      }
    }
  }
})
