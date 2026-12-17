export function draw3d(nodes, cam, w, h, buf, depth, pick, gpu, hit) {
  const { cos, sin, max, min, abs, sqrt } = Math
  const { yaw, pitch, zoom, spread, selected, solo, view } = cam
  const C = cos(yaw),
    S = sin(yaw),
    cp = cos(pitch),
    sp = sin(pitch)
  let cx = 0,
    cy = view === 'Engine' ? 0.141 + 0.548 * spread : 0.67,
    cz = 0
  let L =
    view === 'Exterior'
      ? 6.04 + 1.21 * spread
      : view === 'Interior'
        ? 4.88 + 1.74 * spread
        : 4.67 + 2.05 * spread
  let H =
    view === 'Exterior'
      ? 3.47 + 1.54 * spread
      : view === 'Interior'
        ? 4.34 + 1.58 * spread
        : 4.04 + 2.27 * spread
  if (cam.showroom) {
    L = 6.04 + 1.86 * spread
    H = 2.46 + 0.6 * abs(S) + 1.7 * spread
    cy = 0.545 + 0.28 * spread
  }
  const isolated = solo && selected
  if (isolated) {
    let a = Infinity,
      b = a,
      c = a,
      d = -a,
      e = d,
      f = d
    for (const o of nodes)
      if (o.id === selected) {
        for (let i = 0; i < o.coords.length; i += 10) {
          const x = o.coords[i],
            y = o.coords[i + 1],
            z = o.coords[i + 2]
          a = min(a, x)
          b = min(b, y)
          c = min(c, z)
          d = max(d, x)
          e = max(e, y)
          f = max(f, z)
        }
      }
    cx = (a + d) / 2
    cy = (b + e) / 2
    cz = (c + f) / 2
    L = H = max(0.48, Math.hypot(d - a, e - b, f - c) * 1.14)
  }
  const distance = L * 2.04,
    scale = min(w / L, h / H) * zoom
  if (gpu)
    return gpu.render(
      nodes,
      {
        cx,
        cy,
        cz,
        C,
        S,
        cp,
        sp,
        distance,
        scale,
        w,
        h,
        isolated,
        selected,
        spread: cam.showroom ? 1 : spread,
      },
      hit,
    )
  buf.fill(0)
  depth.fill(-1e8)
  pick.fill(0)
  for (let n = 0; n < nodes.length; n++) {
    const o = nodes[n],
      V = o.coords,
      F = o.faces,
      P = o.out,
      hot = selected === o.id
    if (isolated && !hot) continue
    const s = isolated ? 0 : cam.showroom ? 1 : spread,
      dx = o.shift[0] * s - cx,
      dy = o.shift[1] * s - cy,
      dz = o.shift[2] * s - cz
    const dim = selected && !hot ? 0.59 : 1
    for (let i = 0, j = 0; i < V.length; i += 10, j += 6) {
      const x = V[i] + dx,
        y = V[i + 1] + dy,
        z = V[i + 2] + dz,
        xx = C * x + S * z,
        zz = C * z - S * x,
        D = zz * cp + y * sp
      const k = (scale * distance) / (distance - D)
      P[j] = w * 0.5 + xx * k
      P[j + 1] = h * 0.51 - (y * cp - zz * sp) * k
      P[j + 2] = D
      let nx = C * V[i + 3] + S * V[i + 5],
        ny = V[i + 4],
        nz = C * V[i + 5] - S * V[i + 3]
      const face = cp * nz + sp * ny
      if (face < 0) {
        nx = -nx
        ny = -ny
        nz = -nz
      }
      const gloss = V[i + 9],
        a = abs(face),
        edge = 1 - min(1, a)
      const ref = 2 * ny * a - sp,
        strip = max(0, 1 - abs(ref - 0.44) * 5.8),
        soft = max(0, 1 - abs(ref - 0.83) * 2.7)
      const light =
        gloss === 2
          ? 1.38
          : 0.32 +
            0.57 * max(0, 0.78 * ny - 0.38 * nx + 0.41 * nz) +
            0.18 * max(0, nx) +
            0.12 * max(0, ny) +
            gloss * (soft * 0.32 + strip * 0.22)
      const g =
        gloss === 2
          ? 15
          : gloss * (28 * soft + 86 * strip * strip + 44 * edge * edge + max(0, ny) * 8)
      const warm = max(0, nx - 0.57) * max(0, 1 - abs(ref + 0.16) * 2.7) * gloss * 138
      const tint = hot && !isolated ? 0.65 : 0
      P[j + 3] = min(255, (V[i + 6] * light + g + warm) * dim * (1 - tint) + 255 * tint)
      P[j + 4] = min(
        255,
        (V[i + 7] * light + g * 1.04 + warm * 0.37) * dim * (1 - tint) + 101 * tint,
      )
      P[j + 5] = min(
        255,
        (V[i + 8] * light + g * 1.09 + warm * 0.08) * dim * (1 - tint) + 24 * tint,
      )
    }
    for (let f = 0; f < F.length; f += 3) {
      const A = F[f] * 6,
        B = F[f + 1] * 6,
        T = F[f + 2] * 6,
        x = P[A],
        y = P[A + 1],
        b = P[B],
        c = P[B + 1],
        d = P[T],
        e = P[T + 1]
      const x0 = max(0, Math.ceil(min(x, b, d))),
        x1 = min(w - 1, Math.floor(max(x, b, d))),
        y0 = max(0, Math.ceil(min(y, c, e))),
        y1 = min(h - 1, Math.floor(max(y, c, e)))
      if (x0 > x1 || y0 > y1) continue
      const det = (b - x) * (e - y) - (c - y) * (d - x)
      if (abs(det) < 0.00001) continue
      const ux = (e - y) / det,
        uy = (x - d) / det,
        vx = (y - c) / det,
        vy = (b - x) / det
      for (let l = y0; l <= y1; l++) {
        let U = (x0 - x) * ux + (l - y) * uy,
          W = (x0 - x) * vx + (l - y) * vy
        for (let m = x0, q = l * w + x0; m <= x1; m++, q++, U += ux, W += vx) {
          const R = 1 - U - W
          if (U < -0.00001 || W < -0.00001 || R < -0.00001) continue
          const Z = P[A + 2] * R + P[B + 2] * U + P[T + 2] * W
          if (Z <= depth[q]) continue
          depth[q] = Z
          pick[q] = n + 1
          const p = q * 4
          buf[p] = P[A + 3] * R + P[B + 3] * U + P[T + 3] * W
          buf[p + 1] = P[A + 4] * R + P[B + 4] * U + P[T + 4] * W
          buf[p + 2] = P[A + 5] * R + P[B + 5] * U + P[T + 5] * W
          buf[p + 3] = 255
        }
      }
    }
  }
}
