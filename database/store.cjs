'use strict'
const { DatabaseSync } = require('node:sqlite')
const { readFileSync } = require('node:fs')
const path = require('node:path')
const seed = require('./seed.cjs')
const { model } = require('../shared/risk.mjs')
const { assess, check } = model()

module.exports = function openStore({ testing, empty }) {
  const db = new DatabaseSync(testing ? ':memory:' : path.join(__dirname, '..', 'apex.sqlite'))
  db.exec(readFileSync(path.join(__dirname, 'schema.sql'), 'utf8'))
  const sql = (s) => db.prepare(s)
  function transaction(fn) {
    db.exec('BEGIN IMMEDIATE')
    try {
      let result = fn()
      db.exec('COMMIT')
      return result
    } catch (e) {
      db.exec('ROLLBACK')
      throw e
    }
  }
  const rows = () =>
    sql('SELECT id,data FROM suppliers ORDER BY id')
      .all()
      .map((r) => ({ ...JSON.parse(r.data), id: r.id }))
  function persist(s) {
    const clash = sql('SELECT id FROM suppliers WHERE reg=?').get(s.reg)
    check(!clash || clash.id === s.id, 'Registration number already exists.', 409)
    if (s.id)
      sql('UPDATE suppliers SET reg=?,data=? WHERE id=?').run(s.reg, JSON.stringify(s), s.id)
    else
      s.id = Number(
        sql('INSERT INTO suppliers(reg,data) VALUES(?,?)').run(s.reg, JSON.stringify(s))
          .lastInsertRowid,
      )
    sql('INSERT INTO history(sid,at,snapshot) VALUES(?,?,?)').run(
      s.id,
      new Date().toISOString(),
      JSON.stringify({ ...s, risk: assess(s) }),
    )
    return s.id
  }
  function sweep() {
    for (const s of rows())
      if (s.status === 'Approved' && assess(s).blocks.length)
        persist({
          ...s,
          actor: 'system',
          version: s.version + 1,
          event: 'Approval reopened',
          status: 'Pending',
          note: 'Approval checks failed on re-evaluation. Review certification and policy.',
        })
  }

  if (!empty && !sql('SELECT 1 FROM suppliers LIMIT 1').get()) {
    transaction(() => {
      for (let i = 0; i < 224; i++) persist(seed(i))
    })
  }
  return { sql, transaction, rows, persist, sweep, close: () => db.close() }
}
