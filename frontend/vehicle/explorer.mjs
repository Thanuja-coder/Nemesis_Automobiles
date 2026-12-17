import { geometry } from './geometry.mjs'
import { draw3d } from './projection.mjs'
import { gpuRenderer } from './webgl.mjs'
import { resetCamera } from './camera.mjs'

import { $, panel, esc, riskTag } from '../ui.mjs'
import { model } from '../../shared/risk.mjs'
const M = model()
const models = {}
export let camera = null
export function clearCamera() {
  camera = null
}
export const groupNames = Object.keys(M.groups)
export function viewerMarkup() {
  return `<div class="studio">
    <div class="modelview">
      <div class="viewbar"><div class="viewtabs">${groupNames.map((g) => `<button data-view="${g}">${g}</button>`).join('')}</div>
      <button data-v="spin" title="Toggle auto rotation">Rotate</button></div>
      <div class="viewport"><div class="floor"></div><canvas tabindex="0" aria-label="3D vehicle. Drag or use arrow keys to rotate. Press plus and minus to zoom. Select parts in the list."></canvas><div class="caption"></div></div>
      <div class="tools"><button data-v="minus" aria-label="Zoom out">−</button><button data-v="plus" aria-label="Zoom in">+</button><button data-v="reset">Reset</button><button data-v="spread">Explode</button><button data-v="solo">Isolate</button></div>
      <div class="hint">Drag to rotate <span>•</span> Scroll to zoom <span>•</span> Select a part</div>
    </div>
    <section class="inventory" aria-label="Parts and suppliers"><div class="inventoryTop"></div><div class="inventoryList"></div></section></div>`
}
export function bootView(rows, entrance = false) {
  let viewer
  const studio = $('.studio'),
    stage = $('.viewport')
  let canvas = stage.querySelector('canvas'),
    gpu
  try {
    gpu = gpuRenderer(canvas)
  } catch (e) {
    console.warn('Switching to software 3D.', e)
    const clean = canvas.cloneNode(false)
    canvas.replaceWith(clean)
    canvas = clean
  }
  let soft = gpu ? null : canvas.getContext('2d'),
    img,
    depth,
    pick
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  let cam = camera || (camera = resetCamera()),
    drag = null,
    raf = 0,
    done = false,
    anim = null,
    spin = false,
    last = 0
  const data = rows
  const index = new Map(M.products.map((p) => [p.id, []]))
  for (const s of data) for (const id of M.supplied(s)) index.get(id)?.push(s)
  for (const a of index.values())
    a.sort((x, y) => y.risk.score - x.risk.score || x.name.localeCompare(y.name))
  const product = () => M.product(cam.selected),
    listBox = $('.inventoryList'),
    head = $('.inventoryTop')
  const pieces = () => models[cam.view] || (models[cam.view] = geometry(cam.view))
  const limit = (n, lo, hi) => Math.max(lo, Math.min(hi, n))
  let query = ''
  function render(hit) {
    const rect = stage.getBoundingClientRect()
    if (!rect.width || !rect.height) return
    const ratio = Math.min(
      gpu ? 2 : 1,
      window.devicePixelRatio || 1,
      (gpu ? 2080 : 900) / rect.width,
    )
    const w = Math.max(1, Math.round(rect.width * ratio)),
      h = Math.max(1, Math.round(rect.height * ratio))
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w
      canvas.height = h
      img = null
    }
    if (!gpu && !img) {
      img = soft.createImageData(w, h)
      depth = new Float32Array(w * h)
      pick = new Uint8Array(w * h)
    }
    let selectedIndex = draw3d(pieces(), cam, w, h, img?.data, depth, pick, gpu, hit)
    if (!gpu) {
      soft.putImageData(img, 0, 0)
      if (hit) selectedIndex = pick[hit.y * w + hit.x]
    }
    return pieces()[selectedIndex - 1]?.id
  }
  function tick(time) {
    raf = 0
    if (done) return
    if (anim) {
      const t = limit((time - anim.start) / anim.ms, 0, 1),
        ease = 1 - (1 - t) ** 3
      for (const k of Object.keys(anim.to))
        cam[k] = anim.from[k] + (anim.to[k] - anim.from[k]) * ease
      if (t >= 1) anim = null
    } else if (spin && !drag && !panel.open) cam.yaw += Math.min(50, time - last) * 0.00035
    last = time
    render()
    if (anim || spin) schedule()
  }
  function schedule() {
    if (!done && !raf) raf = requestAnimationFrame(tick)
  }
  function animate(to, ms) {
    if (reduced || !gpu) {
      anim = null
      Object.assign(cam, to)
    } else anim = { from: { ...cam }, to, start: performance.now(), ms }
    schedule()
  }
  function controls() {
    studio
      .querySelectorAll('[data-view]')
      .forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.view === cam.view)))
    const btn = (v) => studio.querySelector(`[data-v="${v}"]`)
    btn('spin').setAttribute('aria-pressed', String(spin))
    btn('spin').textContent = spin ? 'Pause' : 'Rotate'
    btn('solo').disabled = !cam.selected
    btn('solo').textContent = cam.solo ? 'Show all' : 'Isolate'
    btn('solo').setAttribute('aria-pressed', String(cam.solo))
    btn('spread').disabled = cam.solo
    btn('spread').textContent = (anim?.to.spread ?? cam.spread) > 0.05 ? 'Assemble' : 'Explode'
    $('.caption').textContent =
      (product()?.label || 'Nemesis GT  /  ' + cam.view) + (cam.solo ? '  /  Isolated' : '')
    stage.classList.toggle('raised', cam.solo || cam.view !== 'Exterior')
  }
  function inventory() {
    const p = product(),
      q = query.toLowerCase().trim()
    if (!p) {
      const found = M.products.filter(
        (a) => a.group === cam.view && a.label.toLowerCase().includes(q),
      )
      listBox.innerHTML =
        found
          .map(
            (a) =>
              `<button class="partline" data-product="${a.id}"><span>${esc(a.label)}</span><span>${index.get(a.id).length} suppliers</span></button>`,
          )
          .join('') || '<p>No matching components.</p>'
    } else {
      const found = index
        .get(p.id)
        .filter((s) =>
          (s.name + ' ' + s.location + ' ' + s.reg + ' ' + s.risk.level + ' ' + s.status)
            .toLowerCase()
            .includes(q),
        )
      listBox.innerHTML =
        found
          .map(
            (s) =>
              `<button class="vendorline" data-id="${s.id}"><span><b>${esc(s.name)}</b><small>${esc(s.location)} / ${esc(s.status)}</small></span>${riskTag(s.risk)}</button>`,
          )
          .join('') ||
        '<p>No matching suppliers. Check product assignments or try another search.</p>'
    }
  }
  function side() {
    query = ''
    const p = product(),
      n = p ? index.get(p.id).length : M.groups[cam.view].length
    head.innerHTML = `${p ? '<button class="backparts" data-v="back">All ' + cam.view.toLowerCase() + ' parts</button>' : `<small>Supplier catalogue</small>`}<h3>${esc(p?.label || cam.view + ' parts')}</h3><div class="subline">${n} ${p ? 'suppliers, highest risk first' : 'components'}</div><input type="search" placeholder="Search ${p ? 'suppliers' : 'parts'}" aria-label="Search ${p ? 'suppliers' : 'parts'}">`
    head.querySelector('input').oninput = (e) => {
      query = e.target.value
      inventory()
    }
    inventory()
    listBox.scrollTop = 0
    controls()
  }
  function choose(id) {
    if (!M.product(id)) return
    cam.solo = false
    cam.selected = id
    cam.zoom = 1
    spin = false
    if (anim) {
      Object.assign(cam, anim.to)
      anim = null
    }
    if (cam.view === 'Engine' && cam.spread < 0.2) animate({ spread: 1 }, 650)
    if (cam.view === 'Exterior' && ['brake', 'caliper'].includes(id) && cam.spread < 0.15)
      animate({ spread: 0.72 }, 620)
    side()
    schedule()
  }
  function view(g) {
    spin = false
    anim = null
    cam = camera = resetCamera(g)
    const dest = { yaw: cam.yaw, spread: cam.spread, zoom: 1 }
    cam.yaw -= 0.53
    cam.spread = 0
    cam.zoom = 0.83
    animate(dest, 890)
    side()
  }
  function zoom(delta) {
    anim = null
    cam.zoom = limit(cam.zoom * delta, 0.48, 3.6)
    schedule()
    controls()
  }
  studio.onclick = (e) => {
    const b = e.target.closest('button')
    if (!b) return
    const d = b.dataset
    if (d.view) return view(d.view)
    if (d.product) return choose(d.product)
    switch (d.v) {
      case 'back':
        cam.selected = ''
        cam.solo = false
        cam.zoom = 1
        side()
        break
      case 'reset':
        return view(cam.view)
      case 'spin':
        spin = !spin
        break
      case 'spread':
        animate({ spread: (anim?.to.spread ?? cam.spread) > 0.05 ? 0 : 1 }, 740)
        break
      case 'solo':
        cam.solo = !cam.solo
        cam.zoom = 1
        spin = false
        break
      case 'plus':
        return zoom(1.18)
      case 'minus':
        return zoom(1 / 1.18)
      default:
        return
    }
    controls()
    schedule()
  }
  canvas.onpointerdown = (e) => {
    if (!e.isPrimary) return
    canvas.setPointerCapture(e.pointerId)
    drag = { x: e.clientX, y: e.clientY, angle: cam.yaw, elevation: cam.pitch, moved: false }
    anim = null
    spin = false
    controls()
  }
  canvas.onpointermove = (e) => {
    if (!drag || !e.isPrimary) return
    const dx = e.clientX - drag.x,
      dy = e.clientY - drag.y
    if (!drag.moved && Math.hypot(dx, dy) < 4) return
    drag.moved = true
    cam.yaw = drag.angle + dx * 0.009
    cam.pitch = limit(drag.elevation + dy * 0.008, -1.28, 1.51)
    schedule()
  }
  canvas.onpointerup = (e) => {
    if (!drag || !e.isPrimary) return
    if (!drag.moved) {
      const r = canvas.getBoundingClientRect()
      const id = render({
        x: Math.floor(((e.clientX - r.left) * canvas.width) / r.width),
        y: Math.floor(((e.clientY - r.top) * canvas.height) / r.height),
      })
      if (id) choose(id)
    }
    drag = null
  }
  canvas.onpointercancel = () => (drag = null)
  canvas.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault()
      zoom(e.deltaY < 0 ? 1.1 : 1 / 1.1)
    },
    { passive: false },
  )
  canvas.onkeydown = (e) => {
    const i = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', '+', '=', '-'].indexOf(e.key)
    if (i < 0) return
    e.preventDefault()
    anim = null
    spin = false
    if (i < 2) cam.yaw += i ? 0.16 : -0.16
    else if (i < 4) cam.pitch = limit(cam.pitch + (i === 2 ? 0.12 : -0.12), -1.28, 1.51)
    else return zoom(i === 6 ? 1 / 1.15 : 1.15)
    controls()
    schedule()
  }
  const resize = new ResizeObserver(schedule)
  resize.observe(stage)
  viewer = {
    destroy() {
      done = true
      resize.disconnect()
      cancelAnimationFrame(raf)
      gpu?.dispose()
    },
  }
  if (entrance && cam.view === 'Exterior') {
    cam.yaw = 1.83
    cam.pitch = 0.38
    cam.zoom = 0.72
    animate({ yaw: 0.57, pitch: 0.208, zoom: 1 }, 2250)
  }
  side()
  schedule()

  return viewer
}
