import { model } from '../shared/risk.mjs'
import { $, root, panel, esc, logo, icon, badge, riskTag, options } from './ui.mjs'
import { login as accountDialog } from './accounts.mjs'
import { explain, download as exportCSV } from './reports.mjs'
import { showroom } from './vehicle/showroom.mjs'
import { groupNames, viewerMarkup, bootView, camera, clearCamera } from './vehicle/explorer.mjs'
const login = (signup) => accountDialog(popup, signup)
const download = (log) => exportCSV(log, audit, filtered, today)
let viewer
const M = model(),
  { categories, docs, states, financials, compliances, statuses, assess, pending, day } = M
let rows = [],
  role = '',
  today = day(),
  page = 0,
  tab = 'overview',
  filters = {},
  timer,
  editing = null,
  audit = [],
  publicView = true,
  busy = false
const find = (id) => rows.find((x) => x.id === Number(id))
const due = (x) => x.expiry && x.expiry >= today && x.expiry <= day(30) && x.cert === 'Verified'
function toast(msg) {
  const t = $('#toast')
  t.textContent = msg
  t.classList.add('show')
  clearTimeout(timer)
  timer = setTimeout(() => t.classList.remove('show'), 3800)
}
function popup(content, kind = '') {
  panel.className = kind
  panel.innerHTML = `<button type="button" class="x" data-do="close" aria-label="Close">${icon('close')}</button>${content}`
  if (!panel.open) panel.showModal()
  panel.scrollTop = 0
  panel.setAttribute('aria-label', panel.querySelector('h2')?.textContent || 'Nemesis Automobiles')
}
async function api(path, body) {
  const res = await fetch(
    '/api/' + path,
    body
      ? {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        }
      : {},
  )
  const data = await res.json()
  if (!res.ok) {
    if (res.status === 401 && path !== 'login' && path !== 'signup') {
      landing()
      login()
    }
    throw Error(data.error)
  }
  return data
}
function disposeView() {
  viewer?.destroy()
  viewer = null
}
function landing() {
  disposeView()
  clearCamera()
  publicView = true
  panel.close()
  panel.innerHTML = ''
  role = ''
  rows = []
  audit = []
  editing = null
  filters = {}
  page = 0
  tab = 'overview'

  viewer = showroom()
}
async function reload(startup = false) {
  const data = await api('portfolio')
  rows = data.rows
  role = data.role
  today = data.today
  publicView = false
  if (startup) tab = 'vehicle'
  if (tab === 'audit' && role === 'admin') audit = await api('audit')
  else if (tab === 'audit') tab = 'overview'
  workspace(startup)
}
function workspace(entrance = false) {
  if (publicView || !role) return
  disposeView()
  const menu = {
    overview: 'Overview',
    vehicle: '3D explorer',
    review: 'Review queue',
    calendar: 'Expiring soon',
    ...(role === 'admin' ? { clock: 'Audit log' } : {}),
  }
  root.innerHTML = `<div class="work"><aside><div>${logo}<small>Procurement</small></div><nav>${Object.entries(
    menu,
  )
    .map(
      ([key, t]) =>
        `<button class="${tab === (key === 'clock' ? 'audit' : key) ? 'active' : ''}" data-nav="${key === 'clock' ? 'audit' : key}">${icon(key)}${t}</button>`,
    )
    .join(
      '',
    )}</nav><div class="user"><div class="avatar">${role === 'admin' ? 'AD' : 'PM'}</div><div>${role === 'admin' ? 'Administrator' : 'Procurement'}<small>${role === 'admin' ? 'Records & audit' : 'Manager'}</small></div><button title="Sign out" aria-label="Sign out" data-do="logout">${icon('logout')}</button></div></aside>
    <article><div class="top"><div><small>Supplier management</small><h2>${tab === 'overview' ? 'Supplier overview' : tab === 'audit' ? 'Audit log' : menu[tab]}</h2></div>
    <div class="flex">${role === 'admin' ? '<button data-do="invite">Invite manager</button>' : ''}<button data-do="refresh">Refresh</button>${tab !== 'audit' ? `<button class="primary" data-do="add">${icon('plus')} Add supplier</button>` : '<button class="primary" data-do="auditcsv">Export log</button>'}</div></div>
    ${
      tab === 'vehicle'
        ? viewerMarkup()
        : tab === 'audit'
          ? '<div class="card"><div id="list"></div></div>'
          : `
    ${
      tab === 'overview'
        ? `<div class="metrics">${[
            ['Total suppliers', rows.length, 'overview'],
            ['Approved', rows.filter((x) => x.status === 'Approved').length, 'check'],
            ['Pending', rows.filter(pending).length, 'clock'],
            ['High risk', rows.filter((x) => x.risk.level === 'High').length, 'risk'],
          ]
            .map(
              ([t, n, k], i) =>
                `<button data-metric="${i}"><span>${t}${icon(k)}</span><strong>${n}</strong></button>`,
            )
            .join('')}</div>
    <div class="band"><div class="mix">${['Low', 'Medium', 'High']
      .map((l) => {
        let n = rows.filter((x) => x.risk.level === l).length
        return `<button data-level="${l}" class="${l}"><i></i>${l} ${n}</button>`
      })
      .join('')}</div>
    <div class="bar">${['Low', 'Medium', 'High'].map((l) => `<span class="${l}" style="width:${(rows.filter((x) => x.risk.level === l).length * 100) / (rows.length || 1)}%"></span>`).join('')}</div>
    <button data-nav="calendar">${icon('calendar')} ${rows.filter(due).length} renewals in 30 days</button></div>`
        : `<p>${tab === 'calendar' ? 'Verified certificates expiring within 30 days, earliest first.' : 'Pending reviews and open document requests, highest risk first.'}</p>`
    }
    <section class="card"><div class="toolbar"><div class="search">${icon('search')}<input type="search" id="q" aria-label="Search suppliers" placeholder="Search suppliers, IDs, locations" value="${esc(filters.q)}"></div>
    ${[
      ['category', 'Category', categories],
      ['level', 'Risk', ['Low', 'Medium', 'High']],
      ['status', 'Status', [...statuses, 'All open']],
    ]
      .map(
        ([key, title, values]) =>
          `<select aria-label="${title}" data-filter="${key}"><option value="">${title}</option>${options(values, filters[key])}</select>`,
      )
      .join('')}
    <button data-do="clear">Clear</button><button data-do="csv">Export CSV</button></div><div id="list"></div></section>`
    }
    <footer>Pending includes document requests. Expired certificates reopen approvals on the next server check. Sample data uses APX registration IDs.</footer></article></div>`
  if (tab === 'vehicle') viewer = bootView(rows, entrance)
  else list()
}
function filtered() {
  const { q, category, level, status } = filters
  const result = rows.filter(
    (s) =>
      (tab !== 'review' || pending(s)) &&
      (tab !== 'calendar' || due(s)) &&
      (!category || s.category === category) &&
      (!level || s.risk.level === level) &&
      (!status || (status === 'All open' ? pending(s) : s.status === status)) &&
      [s.name, s.reg, s.location, s.contact, s.email]
        .join(' ')
        .toLowerCase()
        .includes((q || '').trim().toLowerCase()),
  )
  if (tab === 'review') result.sort((a, b) => b.risk.score - a.risk.score)
  if (tab === 'calendar') result.sort((a, b) => a.expiry.localeCompare(b.expiry))
  return result
}
function events(items) {
  return items
    .map(
      ({
        record: s,
        at,
      }) => `<section class="event"><small>${esc(new Date(at).toLocaleString('en-IN'))} · ${esc(s.actor)} · V${s.version}</small><h4><button data-id="${s.id}">${esc(s.name)}</button> / ${esc(s.event)} ${riskTag(s.risk)}</h4><p>${esc(s.note)}</p>
      <details><summary>View snapshot</summary><p>${esc(s.reg)} · ${esc(s.category)} · ${esc(s.location)} · ${esc(s.contact)} · ${esc(s.phone)} · ${esc(s.email)}</p>
      <p>Products · ${esc(
        M.supplied(s)
          .map((id) => M.product(id).label)
          .join(', ') || 'Unassigned',
      )}</p><p>GST ${s.gst} · Licence ${s.licence} · ${esc(s.certificate)} ${s.cert} ${esc(s.expiry)}</p><p>Delivery ${s.delivery}% · Quality ${s.quality}/5 · ${s.complaints} complaints · ${s.finance} · ${s.compliance}</p>${explain(s.risk)}</details></section>`,
    )
    .join('')
}
function list() {
  const log = tab === 'audit',
    items = log ? audit : filtered(),
    n = items.length
  page = Math.max(0, Math.min(page, Math.ceil(n / 10) - 1))
  const batch = items.slice(page * 10, page * 10 + 10)
  $('#list').innerHTML =
    (n
      ? log
        ? events(batch)
        : `<div class="scroll"><table><thead><tr><th>Supplier</th><th>Category</th><th>Evidence</th><th>Delivery</th><th>Risk / 100</th><th>Decision</th></tr></thead><tbody>
    ${batch
      .map(
        (
          s,
        ) => `<tr data-id="${s.id}"><td><button class="who" data-id="${s.id}">${esc(s.name)}</button><small>${esc(s.reg)} · ${esc(s.location)}</small></td><td>${esc(s.category)}</td>
    <td>${Object.keys(docs).filter((k) => s[k] === 'Verified' && (k !== 'cert' || s.expiry >= today)).length}/3 verified${s.expiry && s.expiry < today ? '<small class="red">Expired</small>' : due(s) ? `<small>Due ${s.expiry}</small>` : ''}</td><td>${s.delivery}%</td><td>${riskTag(s.risk)}</td><td>${badge(s.status)}</td></tr>`,
      )
      .join('')}</tbody></table></div>`
      : '<p class="empty">No records match this view.</p>') +
    `<div class="pager"><span>${n ? page * 10 + 1 : 0}–${page * 10 + batch.length} of ${n}</span><button data-move="-1" ${!page ? 'disabled' : ''}>Previous</button><button data-move="1" ${(page + 1) * 10 >= n ? 'disabled' : ''}>Next</button></div>`
}

function detail(id) {
  const s = find(id)
  if (!s) return
  editing = s
  const partLabels = M.supplied(s)
    .map((id) => M.product(id).label)
    .join(', ')
  const alt = rows
    .filter(
      (x) =>
        x.id !== s.id &&
        (s.products?.length
          ? x.products?.some((id) => s.products.includes(id))
          : x.category === s.category) &&
        x.status === 'Approved' &&
        x.risk.score < s.risk.score,
    )
    .sort((a, b) => a.risk.score - b.risk.score || b.delivery - a.delivery)
    .slice(0, 3)
  const items = {
    Products: partLabels || 'Unassigned',
    Contact: s.contact,
    Email: s.email,
    Phone: s.phone,
    Location: s.location,
    'GST registration': s.gst,
    'Business licence': s.licence,
    Certification: s.certificate + ' / ' + s.cert,
    'Valid through': s.expiry || '—',
    'On-time delivery': s.delivery + '%',
    Quality: s.quality + '/5',
    'Complaints (90 days)': s.complaints,
    'Financial stability': s.finance,
    Compliance: s.compliance,
  }
  popup(
    `<div class="reportbrand">Nemesis Automobiles <span>Supplier risk assessment</span></div><small>${esc(s.reg)} / ${esc(s.category)} / V${s.version}</small><h2>${esc(s.name)}</h2>
      <div class="flex">${badge(s.status)}<button data-do="edit">Edit & simulate</button><button data-do="print" title="Print or save PDF">${icon('print')} Report</button></div>
      ${s.note ? `<p class="note">${esc(s.event)} by ${esc(s.actor)} · ${esc(s.note)}</p>` : ''}
      ${explain(s.risk)}
      <h3>Supplier file</h3><dl>${Object.entries(items)
        .map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`)
        .join('')}</dl>
      ${
        role === 'manager' && pending(s)
          ? `<form id="decision"><h3>Record a decision</h3><label>Reason or requested evidence<textarea required name="note" maxlength="800" minlength="3" placeholder="Explain the decision or specify missing documents."></textarea></label><p role="alert"></p>
      <div class="actions"><button class="primary" ${s.risk.blocks.length ? 'disabled' : ''} value="Approved">Approve</button><button value="Documents requested">Request documents</button><button class="red" value="Rejected">Reject</button></div><small>Requests are recorded internally. No email is sent.</small></form>`
          : `<div class="notice">${role === 'admin' ? 'Only procurement managers can issue decisions.' : 'Saving a revised assessment starts a new review.'}</div>`
      }
      ${alt.length ? `<h3>Lower-risk alternatives</h3><p>Approved suppliers with a shared product or matching category for unassigned records. Confirm fit before switching.</p>${alt.map((x) => `<button class="alternative" data-id="${x.id}">${esc(x.name)} ${riskTag(x.risk)}</button>`).join('')}` : ''}
      <h3>Review history</h3><div id="history">Loading…</div>`,
    'detail',
  )
  const target = $('#history')
  api('history/' + s.id)
    .then((data) => (target.innerHTML = events(data)))
    .catch((e) => (target.textContent = e.message))
}
function form(s) {
  editing = s || null
  const v = s || { certificate: 'IATF 16949', gst: 'Missing', licence: 'Missing', cert: 'Missing' }
  const input = (k, label, type = 'text', attrs = '') =>
    `<label>${label}<input name="${k}" type="${type}" value="${esc(v[k])}" maxlength="100" ${k === 'expiry' ? '' : 'required'} ${attrs}></label>`
  const select = (k, label, choices) =>
    `<label>${label}<select name="${k}" required>${v[k] === undefined ? '<option value="">Select…</option>' : ''}${options(choices, v[k])}</select></label>`
  popup(
    `<small>${s ? 'Risk simulator / ' + esc(s.reg) : 'Supplier intake'}</small><h2>${s ? 'Reassess supplier' : 'Add supplier'}</h2>
      <form id="edit"><div class="editgrid"><div><h3>Business details</h3><div class="fields">
      ${input('name', 'Supplier name')}${input('reg', 'Registration number', 'text', 'minlength="4"')}${select('category', 'Business category', categories)}${input('location', 'Location')}${input('contact', 'Contact person')}${input('email', 'Business email', 'email')}${input('phone', 'Phone', 'tel')}</div>
      <h3>Products supplied</h3><p>Select all relevant products to link this supplier to the 3D explorer.</p>
      ${groupNames
        .map(
          (group) =>
            `<details class="productpick" ${!s && camera?.selected && camera.view === group ? 'open' : ''}><summary>${group}</summary><div class="fields">${M.products
              .filter((p) => p.group === group)
              .map(
                (p) =>
                  `<label><input type="checkbox" name="products" value="${p.id}" ${(s ? M.supplied(s).includes(p.id) : tab === 'vehicle' && p.id === camera?.selected) ? 'checked' : ''}>${esc(p.label)}</label>`,
              )
              .join('')}</div></details>`,
        )
        .join('')}
      <h3>Document verification</h3><p>Check the business registration number against the original records and confirm licence validity before marking the business licence verified. Check GST and certification separately.</p>
      <div class="fields">${select('gst', docs.gst, states)}${select('licence', docs.licence, states)}${input('certificate', 'Required certificate')}${select('cert', 'Certificate status', states)}${input('expiry', 'Certificate valid through', 'date')}</div>
      <h3>Performance & compliance</h3><div class="fields">
      ${input('delivery', 'On-time delivery (%)', 'number', 'min="0" max="100"')}${input('quality', 'Quality (1–5)', 'number', 'min="1" max="5"')}${input('complaints', 'Complaints in 90 days', 'number', 'min="0" max="9999"')}${select('finance', 'Financial stability', financials)}${select('compliance', 'Compliance', compliances)}</div></div>
      <div class="preview"><small>Live risk preview</small><div id="simulation" aria-live="polite"></div>
      <p>${s ? 'Changes are a simulation until saved. Saving reopens the review.' : 'Your record starts in the review queue.'}</p>
      <p role="alert"></p><div class="actions"><button class="primary">${s ? 'Save reassessment' : 'Register supplier'}</button><button type="button" data-do="cancel">Cancel</button></div></div></div></form>`,
    'wide',
  )
  simulate()
}
function values(f) {
  const fd = new FormData(f),
    data = Object.fromEntries(fd)
  data.products = fd.getAll('products')
  for (const k of ['delivery', 'quality', 'complaints'])
    data[k] = data[k] === '' ? null : Number(data[k])
  return data
}
function simulate() {
  const f = $('#edit'),
    out = $('#simulation')
  f.elements.expiry.disabled = f.elements.cert.value === 'Missing'
  f.elements.expiry.required = f.elements.cert.value === 'Verified'
  const data = values(f)
  if (
    [data.delivery, data.quality, data.complaints].includes(null) ||
    !data.compliance ||
    !data.finance ||
    !['delivery', 'quality', 'complaints', 'expiry'].every((k) => f.elements[k].validity.valid)
  ) {
    out.innerHTML =
      '<p>Complete the performance fields and certificate validity to preview risk.</p>'
    return
  }
  const r = assess(data, today)
  out.innerHTML =
    (editing
      ? `<p>Saved ${editing.risk.score} / Projected ${r.score} <b>(${r.score > editing.risk.score ? '+' : ''}${r.score - editing.risk.score} pts)</b></p>`
      : '') + explain(r)
}
document.addEventListener('click', async (e) => {
  const el = e.target.closest(
    '[data-do],[data-part],[data-id],[data-nav],[data-move],[data-level],[data-metric]',
  )
  if (!el || busy) return
  const d = el.dataset
  try {
    if (d.id) return detail(d.id)
    if (d.move) {
      page += Number(d.move)
      return list()
    }
    if (d.nav) {
      tab = d.nav
      filters = {}
      page = 0
      return await reload()
    }
    if (d.metric || d.level || d.do === 'clear') {
      filters = d.level
        ? { level: d.level }
        : [{}, { status: 'Approved' }, { status: 'All open' }, { level: 'High' }][+d.metric] || {}
      page = 0
      return workspace()
    }
    switch (d.do) {
      case 'signup':
        login(true)
        break
      case 'invite': {
        const result = await api('invite', {})
        popup(
          `<small>Nemesis Automobiles</small><h2>Invite a manager</h2><p>Share this one-time code privately with the intended manager. It expires in 15 minutes or when the server stops.</p><label>Invitation code<input readonly value="${esc(result.code)}"></label><p>On this workstation, sign out and choose Sign up. For later sign-ins, select Invited manager.</p>`,
          'invite',
        )
        panel.querySelector('input').select()
        break
      }
      case 'login':
        login()
        break
      case 'logout':
        await api('logout', {})
        landing()
        break
      case 'refresh':
        await reload()
        toast('Portfolio updated')
        break
      case 'close':
        panel.close()
        break
      case 'cancel':
        editing ? detail(editing.id) : panel.close()
        break
      case 'add':
        form()
        break
      case 'edit':
        form(editing)
        break
      case 'print':
        window.print()
        break
      case 'csv':
        download(false)
        break
      case 'auditcsv':
        download(true)
        break
    }
  } catch (err) {
    if (!panel.open) toast(err.message)
  }
})
document.addEventListener('input', (e) => {
  if (e.target.id === 'q') {
    filters.q = e.target.value
    page = 0
    list()
  }
  if (e.target.closest('#edit')) simulate()
})
document.addEventListener('change', (e) => {
  if (e.target.dataset.filter) {
    filters[e.target.dataset.filter] = e.target.value
    page = 0
    list()
  }
})
document.addEventListener('submit', async (e) => {
  e.preventDefault()
  if (busy) return
  busy = true
  const f = e.target,
    error = f.querySelector('[role=alert]'),
    button = e.submitter
  if (button) button.disabled = true
  error.textContent = ''
  try {
    if (f.id === 'login' || f.id === 'signup') {
      await api(f.id, Object.fromEntries(new FormData(f)))
      clearCamera()
      tab = 'vehicle'
      await reload(true)
      panel.close()
      panel.innerHTML = ''
    } else {
      const payload =
        f.id === 'edit'
          ? { action: 'save', data: values(f) }
          : { action: button?.value, note: f.elements.note.value }
      const data = await api('review', { ...payload, id: editing?.id, version: editing?.version })
      await reload()
      detail(data.id)
      panel.scrollTop = 0
    }
  } catch (err) {
    error.textContent = err.message
    if (!error.isConnected) toast(err.message)
  } finally {
    busy = false
    if (button) button.disabled = false
  }
})
panel.addEventListener('cancel', (e) => {
  if (busy) e.preventDefault()
})
document.addEventListener('keydown', (e) => {
  if (e.key === '/' && !panel.open && $('#q') && document.activeElement !== $('#q')) {
    e.preventDefault()
    $('#q').focus()
  }
})
landing()
api('session')
  .then((s) => {
    if (s.active && publicView && !busy) return reload(true)
  })
  .catch((e) => toast(e.message))
