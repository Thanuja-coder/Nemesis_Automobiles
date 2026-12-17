import { geometry } from './geometry.mjs'
import { draw3d } from './projection.mjs'
import { gpuRenderer } from './webgl.mjs'
import { resetCamera } from './camera.mjs'

import { $, panel, logo, root } from '../ui.mjs'
export function showroom() {
  root.innerHTML = `<div class="premiere">
      <header>${logo}<div class="access"><button class="join" data-do="signup">Sign up</button><button class="primary" data-do="login">Sign in</button></div></header>
      <section class="showroom" aria-labelledby="motto">
        <div class="signature">
          <div class="nameplate"><span></span>Nemesis GT<span></span></div>
          <h1 id="motto"><span>Every part.</span> <em>One pulse.</em></h1>
          <svg class="heartbeat" viewBox="0 0 400 40" aria-hidden="true"><path pathLength="1" fill="none" d="M0 22H159L166 16L174 25L183 22H192L199 3L206 37L213 15L221 22H400"/></svg>
        </div>
        <div class="podium">
          <div class="horizon" aria-hidden="true"></div>
          <div class="disc" aria-hidden="true"></div>
          <div class="contactshadow" aria-hidden="true"></div>
          <canvas class="gt" role="button" tabindex="0" aria-label="Separate and reassemble the Nemesis GT. Drag to turn it or use the arrow keys." aria-describedby="interaction"></canvas>
        </div>
        <div class="showcontrols">
          <button class="separate" id="interaction"><svg width="20" height="20" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.5" aria-hidden="true"><path d="M12 2 2 7l10 5 10-5zM2 12l10 5 10-5M2 17l10 5 10-5"/></svg><span>Hover or tap to reveal the parts</span></button>
          <button class="rotation" aria-label="Pause rotation"></button>
        </div>
      </section>
    </div>`

  return runPremiere()
}
// Keep a separate scene graph for the public turntable. Authenticated
// component positions and supplier selections never enter this scene.
function showCar() {
  const outer = geometry('Exterior')
  const timing = {
    tyre: 0,
    rim: 0.025,
    caliper: 0.05,
    brake: 0.065,
    bumper: 0.08,
    grille: 0.09,
    exhaust: 0.1,
    tail: 0.1,
    headlight: 0.105,
    hood: 0.12,
    shell: 0.155,
    mirror: 0.17,
    glass: 0.21,
    spoiler: 0.225,
  }
  for (const o of outer) {
    const [x, y, z] = o.shift
    const id = o.id
    o.delay = timing[id] || 0
    if (id === 'shell' && y > 0.4) o.shift = [0.09, 0.94, 0]
    else if (id === 'glass') o.shift = [0, y * 1.92, z * 1.68]
    else if (id === 'hood') o.shift = [-0.34, 0.88, 0]
    else if (id === 'spoiler') o.shift = [0.51, 0.58, 0]
    else if (id === 'mirror') o.shift = [-0.12, 0.44, z * 1.71]
    else if (id === 'tyre' || id === 'rim' || id === 'caliper' || id === 'brake') {
      o.shift = [x, y, z * (id === 'rim' ? 2.08 : 1.09)]
    } else if (id === 'shell' && z) o.shift = [x, y, z * 1.48]
    else if (id === 'headlight' || id === 'tail') o.shift = [x * 1.53, y * 1.57, z * 1.42]
    else if (id === 'bumper' || id === 'exhaust' || id === 'grille') o.shift = [x * 1.45, y, z]
  }
  // Compact engine and cockpit placed inside the car, under the removable shell.
  const core = []
  for (const group of ['Engine', 'Interior']) {
    const engine = group === 'Engine'
    for (const n of geometry(group)) {
      if (engine && ['radiator', 'ecu', 'battery'].includes(n.id)) continue
      if (!engine && ['trim', 'sound', 'belt', 'pedals', 'floor'].includes(n.id)) continue
      const v = n.coords
      for (let i = 0; i < v.length; i += 10) {
        v[i] = engine ? -1.41 + v[i] * 0.38 : 0.384 + v[i] * 0.71
        v[i + 1] = engine ? 0.44 + v[i + 1] * 0.34 : 0.143 + v[i + 1] * 0.66
        v[i + 2] *= engine ? 0.48 : 0.753
      }
      n.delay = engine ? 0.2 : 0.26
      n.shift = engine
        ? [0, 0.3 + 0.08 * n.shift[1], 0.045 * n.shift[2]]
        : [0.04, 0.15, 0.045 * n.shift[2]]
      core.push(n)
    }
  }
  const all = outer.concat(core)
  for (const n of all) n.rest = n.shift.slice()
  return { outer, all }
}
function poseCar(scene, phase) {
  const nodes = phase > 0 ? scene.all : scene.outer
  for (const o of nodes) {
    const t = Math.min(1, Math.max(0, (phase - o.delay) / (1 - o.delay)))
    const eased = t * t * (3 - 2 * t)
    for (let k = 0; k < 3; k++) o.shift[k] = o.rest[k] * eased
  }
  return nodes
}
function runPremiere() {
  const stage = $('.podium'),
    play = $('.rotation'),
    action = $('.separate'),
    label = action.querySelector('span')
  const prefers = window.matchMedia('(prefers-reduced-motion: reduce)')
  const touch = window.matchMedia('(hover: none)').matches
  let canvas = $('.gt'),
    gpu = null,
    scene
  try {
    gpu = gpuRenderer(canvas)
  } catch (err) {
    const other = canvas.cloneNode(false)
    canvas.replaceWith(other)
    canvas = other
  }
  const ctx = gpu ? null : canvas.getContext('2d')
  const cam = { ...resetCamera(), showroom: true }
  let frame = 0,
    dead = false,
    prev = null,
    clock = 0,
    angle = 0.6,
    progress = 0,
    cycle = -1,
    hovering = false,
    drag = null
  let stopped = prefers.matches,
    intro = !stopped,
    points,
    pixels,
    depth,
    fit = 1,
    lastCheck = -1000,
    lastX = 0,
    lastY = 0
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
  const smooth = (t) => t * t * (3 - 2 * t)
  const idleLabel = touch ? 'Tap to reveal the parts' : 'Hover or tap to reveal the parts'
  function setUI() {
    play.setAttribute('aria-label', stopped ? 'Start rotation' : 'Pause rotation')
    play.title = stopped ? 'Start rotation' : 'Pause rotation'
    play.innerHTML = `<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="${stopped ? 'M7 4 20 12 7 20Z' : 'M6 5h4v14H6zm8 0h4v14h-4z'}"/></svg>`
    label.textContent = prefers.matches
      ? progress
        ? 'Reassemble car'
        : 'Separate parts'
      : idleLabel
  }
  function wake() {
    if (!frame && !dead && !document.hidden && !panel.open) frame = requestAnimationFrame(tick)
  }
  function resize() {
    const rect = stage.getBoundingClientRect()
    if (!rect.width || !rect.height) return
    const multiplier = Math.min(
      gpu ? 2 : 1,
      window.devicePixelRatio || 1,
      (gpu ? 2380 : 840) / rect.width,
    )
    const w = Math.round(rect.width * multiplier),
      h = Math.round(rect.height * multiplier)
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w
      canvas.height = h
      if (!gpu) {
        pixels = ctx.createImageData(w, h)
        depth = new Float32Array(w * h)
        points = new Uint8Array(w * h)
      }
    }
    wake()
  }
  function render(hit) {
    if (!scene) scene = showCar()
    const w = canvas.width,
      h = canvas.height
    if (!w || !h || (!gpu && !pixels)) return
    const nodes = poseCar(scene, progress)
    const idx = draw3d(nodes, cam, w, h, pixels?.data, depth, points, gpu, hit)
    if (!gpu) {
      ctx.putImageData(pixels, 0, 0)
      if (hit) return points[hit.x + hit.y * w]
    }
    return idx
  }
  function tick(now) {
    frame = 0
    if (dead || panel.open || document.hidden) {
      prev = null
      return
    }
    const dt = prev === null ? 0 : clamp(now - prev, 0, gpu ? 68 : 150)
    prev = now
    clock += dt
    if (intro) {
      const t = clamp(clock / 2180, 0, 1)
      angle = 0.6 + 0.91 * (1 - t) ** 3
      if (t === 1) intro = false
    } else if (!stopped && !drag) {
      angle -= dt * (cycle >= 0 ? 0.000088 : 0.000216)
    }
    if (cycle >= 0) {
      cycle += dt
      if (cycle < 800) progress = smooth(cycle / 800)
      else if (cycle < 1630) progress = 1
      else if (cycle < 2570) progress = 1 - smooth((cycle - 1630) / 940)
      else {
        cycle = -1
        progress = 0
        stage.classList.remove('burst')
      }
    }
    const introFactor = intro ? (1 - clamp(clock / 2180, 0, 1)) ** 3 : 0
    const front = Math.abs(Math.sin(angle)),
      wide = Math.abs(Math.cos(angle))
    fit = 1 + 0.072 * front ** 6
    cam.yaw = angle
    cam.pitch = 0.148 + 0.026 * front + 0.129 * progress + 0.067 * introFactor
    cam.zoom = (1 - 0.145 * introFactor) * fit
    cam.spread = progress
    const w = canvas.width,
      h = canvas.height
    if (w && h) {
      const scale =
        Math.min(w / (6.04 + 1.86 * progress), h / (2.46 + 0.6 * front + 1.7 * progress)) * cam.zoom
      stage.style.setProperty(
        '--width',
        clamp((((4.6 * wide + 2.02 * front) * scale) / w) * 100, 18, 94).toFixed(2) + '%',
      )
      stage.style.setProperty(
        '--base',
        (51 + (100 * scale * (0.67 + 0.16 * front + 0.37 * progress)) / h).toFixed(2) + '%',
      )
      stage.style.setProperty('--heat', (0.25 + 0.53 * progress).toFixed(2))
    }
    render()
    if (!stopped || cycle >= 0 || intro) wake()
    else prev = null
  }
  function separate() {
    if (panel.open || dead || cycle >= 0) return
    intro = false
    if (prefers.matches) {
      progress = progress ? 0 : 1
      setUI()
    } else {
      cycle = 0
      stage.classList.add('burst')
    }
    wake()
  }
  function pause() {
    stopped = !stopped
    intro = false
    setUI()
    wake()
  }
  function within(e) {
    const rect = canvas.getBoundingClientRect()
    const x = (e.clientX - rect.left) / rect.width,
      y = (e.clientY - rect.top) / rect.height
    if (x <= 0 || x >= 1 || y <= 0 || y >= 1) return false
    const loc = { x: Math.floor(x * canvas.width), y: Math.floor(y * canvas.height) }
    if (!gpu) return !!points?.[loc.x + loc.y * canvas.width]
    return !!render(loc)
  }
  canvas.onpointermove = (e) => {
    if (drag && drag.id === e.pointerId) {
      const dx = e.clientX - drag.x
      if (Math.abs(dx) > 5) drag.moved = true
      if (drag.moved) {
        angle = drag.angle + dx * 0.008
        wake()
      }
      return
    }
    if (e.pointerType !== 'mouse' || prefers.matches || cycle >= 0 || panel.open) return
    const now = performance.now()
    if (now - lastCheck < 36 && Math.hypot(e.clientX - lastX, e.clientY - lastY) < 10) return
    lastCheck = now
    lastX = e.clientX
    lastY = e.clientY
    const inside = within(e)
    if (inside && !hovering) separate()
    hovering = inside
  }
  canvas.onpointerleave = () => {
    hovering = false
  }
  canvas.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0) return
    intro = false
    canvas.setPointerCapture(e.pointerId)
    drag = { id: e.pointerId, x: e.clientX, angle, moved: false }
  }
  canvas.onpointerup = (e) => {
    if (drag?.id !== e.pointerId) return
    if (!drag.moved) separate()
    drag = null
    wake()
  }
  canvas.onpointercancel = () => {
    drag = null
    wake()
  }
  canvas.onkeydown = (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      if (!e.repeat) separate()
    }
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault()
      intro = false
      angle += e.key === 'ArrowLeft' ? -0.14 : 0.14
      wake()
    }
  }
  play.onclick = pause
  action.onclick = separate
  function resume() {
    prev = null
    wake()
  }
  function preferences() {
    stopped = prefers.matches
    intro = false
    progress = 0
    cycle = -1
    stage.classList.remove('burst')
    setUI()
    wake()
  }
  const observer = new ResizeObserver(resize)
  observer.observe(stage)
  panel.addEventListener('close', resume)
  document.addEventListener('visibilitychange', resume)
  prefers.addEventListener('change', preferences)
  const viewer = {
    destroy() {
      dead = true
      cancelAnimationFrame(frame)
      observer.disconnect()
      panel.removeEventListener('close', resume)
      document.removeEventListener('visibilitychange', resume)
      prefers.removeEventListener('change', preferences)
      gpu?.dispose()
    },
  }
  setUI()
  resize()
  return viewer
}
