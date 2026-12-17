import assert from 'node:assert/strict'
import test from 'node:test'
import { model } from '../shared/risk.mjs'
import seed from '../database/seed.cjs'
import openStore from '../database/store.cjs'

const { assess, day, transition, validate } = model()
const renewed = () => ({ ...seed(0), cert: 'Verified', expiry: day(365) })

test('Aruna can be approved only after the missing certificate is resolved', () => {
  const original = seed(0)
  assert.equal(assess(original).score, 68)
  const approval = { action: 'Approved', version: 1, note: 'Checked the certificate.' }
  assert.throws(() => transition(original, approval, 'manager'), /approval blocks/)
  const updated = transition(original, { action: 'save', data: renewed(), version: 1 }, 'manager')
  assert.equal(assess(updated).score, 8)
  assert.equal(transition(updated, { ...approval, version: 2 }, 'manager').status, 'Approved')
})

test('the valid-through date is inclusive and must be a calendar date', () => {
  const s = { ...renewed(), expiry: '2028-02-29' }
  assert.equal(assess(s, '2028-02-29').score, 8)
  assert.equal(assess(s, '2028-03-01').score, 68)
  assert.throws(() => validate({ ...s, expiry: '2027-02-29' }), /expiry date/)
})

test('an unverified document still blocks a low-risk supplier', () => {
  const result = assess({ ...renewed(), gst: 'Submitted' })
  assert.equal(result.level, 'Low')
  assert.ok(result.blocks.length)
})

test('the displayed score is capped while individual penalties are preserved', () => {
  const risk = assess({ ...seed(0), finance: 'Distressed', compliance: 'Failed' })
  assert.equal(risk.score, 100)
  assert.equal(risk.raw, 158)
  assert.equal(
    risk.raw,
    risk.factors.reduce((total, factor) => total + factor.points, 0),
  )
})

test('a lapsed approval reopens once and preserves both snapshots', (t) => {
  const store = openStore({ testing: true, empty: true })
  t.after(() => store.close())
  store.persist({ ...renewed(), expiry: day(-1), status: 'Approved' })
  store.transaction(store.sweep)
  store.transaction(store.sweep)
  const [current] = store.rows()
  assert.equal(current.status, 'Pending')
  assert.equal(current.version, 2)
  const states = store
    .sql('SELECT snapshot FROM history ORDER BY id')
    .all()
    .map((row) => JSON.parse(row.snapshot).status)
  assert.deepEqual(states, ['Approved', 'Pending'])
})
