import { esc } from './ui.mjs'
import { model } from '../shared/risk.mjs'
const M = model()
export function explain(r) {
  return `<div class="score ${r.level}"><div class="dial" style="--n:${r.score}%"><strong>${r.score}</strong></div><div><small>Risk score / 100</small><h3>${r.level} risk</h3><div class="muted">${r.blocks.length ? 'Approval blocked' : 'Eligible for manager review'}</div></div></div>
      ${r.factors.map((f) => `<div class="factor"><div><b>${esc(f.reason)}</b><p>${esc(f.fix)}</p></div><strong>+${f.points}</strong></div>`).join('') || '<p>All documents verified. No performance or compliance penalties.</p>'}
      ${r.raw > 100 ? `<p>${r.raw} points capped at 100.</p>` : ''}${r.blocks.length ? `<div class="notice">${r.blocks.map(esc).join(' ')}</div>` : ''}
      <details><summary>How scoring works</summary><p>Start at zero and add penalties. Low is 0–24, medium is 25–59 and high is 60–100. Missing or expired certification adds 60. Missing GST or a licence adds 30 each. Submitted evidence adds 10 per item until verified.</p><p>Delivery below 95%, 85% or 75% adds 10, 22 or 35 respectively. Quality ratings from 5 to 1 add 0, 8, 15, 22 or 30. Each complaint adds 8 up to 32. Financial watch adds 12 and distress adds 30. Partial compliance adds 20 and failure adds 60.</p><p>Approval requires verified documentation, full compliance and a score below 60. This is an explainable rule system. Scores are not probabilities.</p></details>`
}
export function download(log, audit, filtered, today) {
  let header = [
    'Registration',
    'Name',
    'Category',
    'Products',
    'Location',
    'Contact',
    'Email',
    'Phone',
    'GST',
    'Licence',
    'Certificate',
    'State',
    'Valid through',
    'Delivery %',
    'Quality',
    'Complaints',
    'Finance',
    'Compliance',
    'Score',
    'Risk',
    'Reasons',
    'Status',
    'Version',
    'Action',
    'Actor',
    'Note',
  ]
  if (log) header.unshift('Time')
  const lines = (log ? audit : filtered().map((record) => ({ record }))).map(
    ({ record: s, at }) => [
      ...(log ? [at] : []),
      s.reg,
      s.name,
      s.category,
      M.supplied(s)
        .map((id) => M.product(id).label)
        .join(' / '),
      s.location,
      s.contact,
      s.email,
      s.phone,
      s.gst,
      s.licence,
      s.certificate,
      s.cert,
      s.expiry,
      s.delivery,
      s.quality,
      s.complaints,
      s.finance,
      s.compliance,
      s.risk.score,
      s.risk.level,
      s.risk.factors.map((f) => f.reason + ' +' + f.points).join(' / '),
      s.status,
      s.version,
      s.event,
      s.actor,
      s.note,
    ],
  )
  const cell = (x) =>
    '"' +
    String(x ?? '')
      .replace(/^\s*[=+\-@]/, "'$&")
      .replace(/"/g, '""') +
    '"'
  const url = URL.createObjectURL(
    new Blob(['\uFEFF' + [header, ...lines].map((row) => row.map(cell).join(',')).join('\r\n')], {
      type: 'text/csv;charset=utf-8',
    }),
  )
  const a = document.createElement('a')
  a.href = url
  a.download = `Nemesis-Automobiles-${log ? 'history' : 'suppliers'}-${today}.csv`
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 3000)
}
