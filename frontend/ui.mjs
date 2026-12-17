export const $ = (q) => document.querySelector(q),
  root = $('#root'),
  panel = $('#panel')
export const esc = (s) =>
  String(s ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  )
export const logo = `<span class="logo" aria-label="Nemesis Automobiles"><svg viewBox="0 0 48 36" width="41" fill="currentColor" aria-hidden="true"><path d="M1 34 10 2h9l12 19 5-19h10l-9 32h-9L16 15l-5 19z"/></svg><span>Nemesis <span>Automobiles</span></span></span>`
export const icons = {
  vehicle: 'M2 16v-5l3-6h14l3 6v5h-2v3h-3v-3H7v3H4v-3z M2 11h20 M6 13h2 M16 13h2',
  overview: 'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
  review: 'M5 5h14v16H5z M9 3h6v4H9z M8 14l3 3 5-6',
  clock: 'M3 12a9 9 0 1 0 3-6L3 9 M3 4v5h5 M12 7v6l3 2',
  logout: 'M10 4H4v16h6 M9 12h12 M17 8l4 4-4 4',
  risk: 'M12 3 2 21h20z M12 9v5 M12 17v.1',
  check: 'M3 12a9 9 0 1 0 18 0 9 9 0 1 0-18 0 M8 12l3 3 5-6',
  search: 'M3 10a7 7 0 1 0 14 0 7 7 0 1 0-14 0 M15 15l6 6',
  plus: 'M12 4v16 M4 12h16',
  close: 'M5 5l14 14 M19 5 5 19',
  print: 'M6 8V3h12v5 M6 17H3V8h18v9h-3 M6 14h12v7H6z',
  calendar: 'M3 6h18v15H3z M3 11h18 M8 3v5 M16 3v5',
}
export const icon = (k) =>
  `<svg width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round" stroke-linecap="round" viewBox="0 0 24 24" aria-hidden="true"><path d="${icons[k]}"/></svg>`
export const badge = (v, label = v) =>
  `<span class="badge ${esc(v.split(' ')[0])}">${esc(label)}</span>`
export const riskTag = (r) => badge(r.level, `${r.level} · ${r.score}`)
export const options = (list, value) =>
  list
    .map((v) => `<option ${v === value ? 'selected' : ''} value="${esc(v)}">${esc(v)}</option>`)
    .join('')
