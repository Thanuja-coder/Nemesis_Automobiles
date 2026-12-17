export function geometry(view) {
  const PI = Math.PI,
    { cos, sin, sqrt, max, min, abs, hypot } = Math
  const nodes = [],
    steel = 0x9caaba,
    bright = 0xe2e9f2,
    paint = 0x9ca8b6,
    slate = 0x424e61,
    dark = 0x222a35,
    black = 0x101621,
    orange = 0xff571d,
    copper = 0xc77545,
    glass = 0x152538,
    ice = 0xd3fbff,
    red = 0xff2827
  let active
  function part(id, shift = [0, 0, 0]) {
    active = { id, shift, verts: [], faces: [] }
    nodes.push(active)
  }
  const add = (a, b) => a.map((x, i) => x + b[i]),
    sub = (a, b) => a.map((x, i) => x - b[i]),
    mul = (a, k) => a.map((x) => x * k)
  const unit = (v) => mul(v, 1 / (hypot(...v) || 1)),
    cross = (a, b) => [
      a[1] * b[2] - a[2] * b[1],
      a[2] * b[0] - a[0] * b[2],
      a[0] * b[1] - a[1] * b[0],
    ]
  function surface(c, u, v, fn, shine = 0.45) {
    const V = active.verts,
      F = active.faces,
      start = V.length
    for (let j = 0; j <= v; j++)
      for (let i = 0; i <= u; i++) {
        const p = fn(i / u, j / v, i, j)
        V.push([...p, 0, 0, 0, (c >> 16) & 255, (c >> 8) & 255, c & 255, shine])
        if (!i || !j) continue
        const d = V.length - 1,
          a = d - u - 2,
          b = a + 1,
          l = d - 1
        const n = unit(cross(sub(V[b], V[a]), sub(V[l], V[a])))
        for (const k of [a, b, l, d]) for (let t = 0; t < 3; t++) V[k][3 + t] += n[t]
        F.push(a, b, d, d, l, a)
      }
    for (let k = start; k < V.length; k++) {
      const p = V[k],
        h = hypot(p[3], p[4], p[5]) || 1
      p[3] /= h
      p[4] /= h
      p[5] /= h
    }
  }
  function quad(c, a, b, d, e, shine) {
    surface(c, 1, 1, (u, v) => (v ? (u ? d : e) : u ? b : a), shine)
  }
  function box(c, p, size, angle = 0, shine = 0.32, rot = 0) {
    const corners = []
    for (let i = 0; i < 8; i++) {
      let [x, y, z] = size.map((s, j) => s * (((i >> j) & 1) - 0.5)),
        X = x * cos(angle) - y * sin(angle),
        Y = x * sin(angle) + y * cos(angle)
      corners.push(add(p, [X * cos(rot) - z * sin(rot), Y, z * cos(rot) + X * sin(rot)]))
    }
    for (const face of [
      [0, 1, 3, 2],
      [4, 5, 7, 6],
      [0, 1, 5, 4],
      [2, 3, 7, 6],
      [0, 2, 6, 4],
      [1, 3, 7, 5],
    ])
      quad(c, ...face.map((i) => corners[i]), shine)
  }
  function frame(a, b) {
    const n = unit(sub(b, a)),
      u = unit(cross(n, abs(n[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])),
      v = cross(n, u)
    return (p, t, r) => add(add(p, mul(u, r * cos(t))), mul(v, r * sin(t)))
  }
  function pipe(c, a, b, r, n = 12, r2 = r, shine = 0.48) {
    const point = frame(a, b)
    surface(c, n, 1, (u, v) => point(v ? b : a, u * 2 * PI, v ? r2 : r), shine)
    for (const [p, R] of [
      [a, r],
      [b, r2],
    ])
      surface(c, n, 1, (u, v) => point(p, u * 2 * PI, v ? R : 0.00001), shine)
  }
  function ring(c, p, axis, r, w, n = 24, m = 6, shine = 0.48) {
    const point = frame(p, add(p, axis))
    surface(
      c,
      n,
      m,
      (u, v) => point(add(p, mul(axis, w * sin(v * PI * 2))), u * PI * 2, r + w * cos(v * PI * 2)),
      shine,
    )
  }
  function tube(c, path, r, n = 8) {
    for (let i = 1; i < path.length; i++) pipe(c, path[i - 1], path[i], r, n)
  }
  function ball(c, p, size, shine = 0.45, n = 16) {
    surface(
      c,
      n,
      10,
      (u, v) => {
        const a = 2 * PI * u,
          b = PI * (v - 0.5)
        return add(p, [size[0] * cos(a) * cos(b), size[1] * sin(b), size[2] * sin(a) * cos(b)])
      },
      shine,
    )
  }
  const sides = [-1, 1]
  const interpolate = (list, x) => {
    let j = 1
    while (j < list.length - 1 && x > list[j][0]) j++
    const [a, y] = list[j - 1],
      [b, z] = list[j]
    return y + (z - y) * max(0, min(1, (x - a) / (b - a)))
  }
  if (view === 'Exterior') {
    const width = (x) =>
      interpolate(
        [
          [-2.42, 0.64],
          [-2.34, 0.845],
          [-2.1, 0.956],
          [-1.55, 1.003],
          [-0.9, 0.953],
          [0.12, 0.91],
          [1.12, 0.99],
          [1.56, 1.024],
          [2.05, 0.99],
          [2.37, 0.86],
          [2.43, 0.75],
        ],
        x,
      )
    const top = (x) =>
      interpolate(
        [
          [-2.42, 0.51],
          [-2.14, 0.646],
          [-1.65, 0.724],
          [-1, 0.8],
          [-0.75, 0.823],
          [0.38, 0.84],
          [1.54, 0.91],
          [2.43, 0.85],
        ],
        x,
      )
    const crown = (x) =>
      top(x) +
      0.148 * Math.exp(-(((x + 1.61) / 0.54) ** 2)) +
      0.088 * Math.exp(-(((x - 1.48) / 0.62) ** 2))
    const arch = (x) => {
      const d = min(abs(x + 1.535), abs(x - 1.535))
      return d < 0.446 ? 0.416 + sqrt(0.446 ** 2 - d * d) : 0.145
    }
    const lid = (x, w) => top(x) + 0.033 * (1 - w * w) + (crown(x) - top(x)) * w ** 3
    for (let side of sides) {
      const edge = (x, w) => [x, lid(x, w), side * width(x) * 0.91 * w]
      const skin = (x, t) => [
        x,
        crown(x) * (1 - t) + arch(x) * t,
        side *
          width(x) *
          interpolate(
            [
              [0, 0.91],
              [0.1, 0.98],
              [0.21, 1],
              [0.27, 0.992],
              [0.6, 0.963],
              [0.66, 0.958],
              [0.73, 0.962],
              [0.84, 0.982],
              [0.87, 0.974],
              [1, 0.917],
            ],
            t,
          ),
      ]
      part('shell', [0, 0, side * 0.23])
      surface(paint, 144, 16, (u, v) => skin(-2.42 + 4.85 * u, v), 0.95)
      for (const [a, b, w, id] of [
        [-2.42, -2.23, 0, 'shell'],
        [-2.23, -0.785, 0, 'hood'],
        [-0.785, 2.43, 0, 'shell'],
      ]) {
        part(id, id === 'hood' ? [-0.2, 0.5, 0] : [0, 0, 0])
        surface(paint, 42, 9, (u, v) => edge(a + (b - a) * u, 0.77 * v), 1)
        part('shell', [0, 0, side * 0.23])
        surface(paint, 42, 6, (u, v) => edge(a + (b - a) * u, 0.77 + 0.23 * v), 1)
      }
      tube(
        slate,
        Array.from({ length: 13 }, (_, i) => edge(-2.23 + (1.445 * i) / 12, 0.77)),
        0.005,
        5,
      )
      for (const x of [-1.535, 1.535]) {
        const curve = Array.from({ length: 25 }, (_, i) => {
          let a = (PI * i) / 24,
            t = x + 0.447 * cos(a)
          return [t, 0.413 + 0.447 * sin(a), side * (width(t) * 0.96)]
        })
        tube(dark, curve, 0.014, 5)
      }
      box(dark, [0, 0.148, side * 0.893], [2.2, 0.093, 0.117], 0, 0.6)
      box(steel, [0, 0.127, side * 0.953], [2.08, 0.022, 0.024])
      for (let j = 0; j < 2; j++)
        tube(
          slate,
          Array.from({ length: 17 }, (_, i) => {
            const t = 0.04 + (0.86 * i) / 16
            return add(skin(j ? 0.949 - 0.19 * t : -0.85 + 0.05 * t, t), [0, 0, side * 0.004])
          }),
          0.0045,
          4,
        )
      box(dark, [0.591, 0.725, side * 0.939], [0.197, 0.024, 0.035], 0.05)
      part('headlight', [-0.35, 0.16, side * 0.14])
      for (const [k, c] of [
        [0, dark],
        [1, ice],
        [2, ice],
      ]) {
        const z0 = 0.48,
          z1 = 0.834
        surface(
          c,
          14,
          2,
          (u, v) => {
            const z = z0 + (z1 - z0) * u,
              x = -2.4 + 0.244 * u * u + (k === 0 ? 0.141 * v : 0.027 * (k - 1) + 0.027 * v + 0.02)
            return [x, lid(x, z / (width(x) * 0.91)) + 0.009 + k * 0.006, side * z]
          },
          k ? 2 : 0.4,
        )
      }
      part('tail', [0.32, 0.12, side * 0.13])
      box(dark, [2.432, 0.709, side * 0.407], [0.059, 0.135, 0.815])
      for (let y of [0.692, 0.738]) box(red, [2.468, y, side * 0.41], [0.013, 0.018, 0.794], 0, 2)
      part('mirror', [0, 0.25, side * 0.4])
      pipe(dark, [-0.65, 0.835, side * 0.82], [-0.611, 0.946, side * 1.065], 0.026)
      ball(dark, [-0.61, 0.946, side * 1.064], [0.125, 0.058, 0.118])
      ball(paint, [-0.61, 0.966, side * 1.064], [0.123, 0.048, 0.118], 1)
      part('exhaust', [0.4, 0, side * 0.2])
      pipe(steel, [2.28, 0.232, side * 0.585], [2.51, 0.232, side * 0.585], 0.079, 20)
      pipe(black, [2.512, 0.232, side * 0.585], [2.514, 0.232, side * 0.585], 0.065, 20)
      for (let dir of sides) {
        const x = dir * 1.535,
          y = 0.408
        const disc = (color, z, h, r, n = 28, shine = 0.4) =>
          pipe(color, [x, y, z * side], [x, y, (z + h) * side], r, n, r, shine)
        part('tyre', [0, 0, side * 0.87])
        const outline = [
          [0.724, 0.317],
          [0.729, 0.377],
          [0.752, 0.401],
          [0.787, 0.408],
          [0.926, 0.408],
          [0.965, 0.4],
          [0.987, 0.38],
          [0.999, 0.339],
          [0.987, 0.318],
        ]
        surface(
          0x1b2029,
          48,
          outline.length - 1,
          (u, v, i, j) => [
            x + outline[j][1] * cos(2 * PI * u),
            y + outline[j][1] * sin(2 * PI * u),
            side * outline[j][0],
          ],
          0.19,
        )
        for (let z of [0.805, 0.87, 0.922])
          ring(black, [x, y, side * z], [0, 0, 1], 0.406, 0.004, 36, 4, 0.1)
        part('brake', [0, 0, side * 0.13])
        disc(steel, 0.859, 0.03, 0.25, 36)
        disc(dark, 0.89, 0.012, 0.127)
        for (let n = 0; n < 12; n++) {
          const a = (n * PI) / 6
          pipe(
            black,
            [x + 0.209 * cos(a), y + 0.209 * sin(a), side * 0.89],
            [x + 0.209 * cos(a), y + 0.209 * sin(a), side * 0.893],
            0.011,
            5,
          )
        }
        part('caliper', [dir * 0.2, 0.15, side * 0.285])
        box(
          orange,
          [x - 0.189 * dir, y + 0.04, side * 0.91],
          [0.091, 0.238, 0.08],
          -0.15 * dir,
          0.45,
        )
        part('rim', [0, 0, side * 0.55])
        ring(bright, [x, y, side * 0.98], [0, 0, 1], 0.316, 0.015, 44, 7, 0.94)
        ring(slate, [x, y, side * 0.958], [0, 0, 1], 0.307, 0.022, 40, 6)
        disc(slate, 0.9, 0.086, 0.079)
        disc(black, 0.987, 0.01, 0.052)
        for (let n = 0; n < 10; n++) {
          const a = (n * PI) / 5
          box(
            slate,
            [x + 0.181 * cos(a), y + 0.181 * sin(a), side * 0.965],
            [0.254, 0.049, 0.056],
            a + 0.14,
            0.86,
          )
          box(
            steel,
            [x + 0.181 * cos(a), y + 0.181 * sin(a), side * 0.995],
            [0.247, 0.012, 0.006],
            a + 0.14,
            0.88,
          )
        }
      }
    }
    part('shell')
    box(black, [0, 0.215, 0], [4.48, 0.13, 1.49])
    for (let sign of sides) {
      part('shell')
      const x = sign < 0 ? -2.414 : 2.42
      box(
        paint,
        [x, sign < 0 ? 0.348 : 0.498, 0],
        [0.047, sign < 0 ? 0.342 : 0.684, sign < 0 ? 1.3 : 1.51],
        0,
        0.8,
      )
      part('bumper', [sign * 0.48, -0.054, 0])
      box(dark, [x, 0.144, 0], [0.196, 0.084, sign < 0 ? 1.65 : 1.78])
      box(steel, [x, 0.109, 0], [0.229, 0.014, sign < 0 ? 1.67 : 1.8])
    }
    part('grille', [-0.35, 0, 0])
    box(black, [-2.449, 0.313, 0], [0.044, 0.251, 1.101])
    for (let i = -10; i <= 10; i++) box(slate, [-2.475, 0.315, 0.048 * i], [0.016, 0.219, 0.012])
    for (let s of sides) {
      box(black, [-2.4, 0.309, s * 0.712], [0.072, 0.235, 0.177], 0, 0.3, -s * 0.43)
      for (let i = 0; i < 3; i++)
        box(slate, [-2.44, 0.24 + 0.07 * i, s * 0.702], [0.02, 0.012, 0.14], 0, 0.3, -s * 0.43)
    }
    // Rear valance, diffuser, sill trim and a small machined N emblem.
    part('bumper', [0.48, -0.054, 0])
    box(dark, [2.455, 0.283, 0], [0.033, 0.199, 1.52], -0.046, 0.65)
    box(black, [2.476, 0.255, 0], [0.041, 0.156, 0.898], 0, 0.55)
    for (let i = -3; i <= 3; i++)
      box(slate, [2.469, 0.202, i * 0.121], [0.159, 0.156, 0.023], 0.12, 0.86)
    box(steel, [2.478, 0.366, 0], [0.025, 0.016, 1.472], -0.07, 0.88)
    box(dark, [2.454, 0.502, 0], [0.026, 0.155, 0.519], 0, 0.3)
    box(black, [2.472, 0.504, 0], [0.014, 0.118, 0.42])
    for (const s of sides) {
      box(red, [2.477, 0.427, 0.655 * s], [0.019, 0.019, 0.157], 0, 2)
      box(slate, [2.465, 0.43, 0.655 * s], [0.023, 0.047, 0.187])
      box(steel, [2.459, 0.55, s * 0.591], [0.031, 0.021, 0.24])
      box(black, [2.459, 0.571, s * 0.588], [0.03, 0.025, 0.237])
    }
    for (const end of sides) {
      part(end < 0 ? 'grille' : 'bumper', end < 0 ? [-0.35, 0, 0] : [0.48, -0.054, 0])
      const x = end < 0 ? -2.502 : 2.485
      const y = end < 0 ? 0.32 : 0.505
      const size = end < 0 ? 0.072 : 0.086
      for (const s of sides)
        pipe(
          bright,
          [x, y - size * 0.48, s * size * 0.51],
          [x, y + size * 0.48, s * size * 0.51],
          0.009,
          6,
        )
      pipe(
        orange,
        [x, y - size * 0.48, -end * size * 0.51],
        [x, y + size * 0.48, end * size * 0.51],
        0.011,
        7,
      )
    }
    part('headlight', [-0.35, 0.16, 0])
    for (const s of sides) {
      tube(
        black,
        [
          [-2.42, 0.508, s * 0.42],
          [-2.393, 0.522, s * 0.61],
          [-2.32, 0.545, s * 0.824],
        ],
        0.029,
        7,
      )
      tube(
        ice,
        [
          [-2.452, 0.513, s * 0.42],
          [-2.423, 0.54, s * 0.608],
          [-2.353, 0.565, s * 0.817],
        ],
        0.012,
        8,
      )
    }
    part('shell')
    for (const s of sides) {
      tube(
        slate,
        [
          [-1.07, 0.19, s * 0.937],
          [0.71, 0.18, s * 0.914],
          [1.065, 0.248, s * 0.951],
        ],
        0.024,
        6,
      )
      tube(
        copper,
        [
          [-1.04, 0.179, s * 0.951],
          [0.71, 0.168, s * 0.932],
          [1.06, 0.234, s * 0.963],
        ],
        0.007,
        5,
      )
    }
    part('spoiler', [0.27, 0.29, 0])
    for (const s of sides) box(slate, [2.18, 0.925, s * 0.57], [0.1, 0.137, 0.034], -0.2)
    box(dark, [2.208, 0.99, 0], [0.219, 0.038, 1.97], 0.115, 0.83)
    const roof = (x) =>
      interpolate(
        [
          [-0.925, 0.812],
          [-0.706, 0.945],
          [-0.194, 1.258],
          [0.024, 1.342],
          [0.318, 1.369],
          [0.8, 1.351],
          [1.08, 1.289],
          [1.62, 1.058],
          [2.014, 0.904],
        ],
        x,
      )
    const canopy = (x, q) => [x, roof(x) - 0.043 * q * q, q * (0.821 - (roof(x) - 0.81) * 0.374)]
    for (const [a, b, id] of [
      [-0.925, -0.055, 'glass'],
      [-0.055, 0.963, 'shell'],
      [0.963, 2.014, 'glass'],
    ]) {
      part(id, [0, id === 'shell' ? 0.48 : 0.29, 0])
      surface(
        id === 'glass' ? glass : paint,
        32,
        20,
        (u, v) => canopy(a + (b - a) * u, 2 * v - 1),
        0.98,
      )
      for (let s of sides) {
        part('glass', [0, 0.18, 0.32 * s])
        surface(
          glass,
          28,
          5,
          (u, v) => {
            const x = a + (b - a) * u,
              upper = canopy(x, s),
              bottom = [x, top(x), s * 0.839]
            return add(mul(upper, 1 - v), mul(bottom, v))
          },
          0.9,
        )
        part('shell', [0, 0.15, s * 0.16])
        tube(
          paint,
          Array.from({ length: 17 }, (_, j) => canopy(a + ((b - a) * j) / 16, s)),
          0.028,
          7,
        )
        if (a < 0 && b > 0)
          quad(
            dark,
            [0.492, 0.836, s * 0.851],
            [0.578, 0.836, s * 0.851],
            [0.619, 1.31, s * 0.629],
            [0.54, 1.31, s * 0.629],
          )
      }
    }
    for (let s of sides) {
      part('shell', [0, 0.08, 0.23 * s])
      surface(
        paint,
        24,
        6,
        (u, v) => {
          let x = 1.08 + 0.934 * u
          return add(mul(canopy(x, s), 1 - v), mul([x, top(x), s * (0.84 - 0.38 * u)], v))
        },
        0.94,
      )
    }
  }
  if (view === 'Engine') {
    const X = [1, 0, 0],
      Z = [0, 0, 1]
    const shaft = (c, x1, x2, y, z, r, n = 14) => pipe(c, [x1, y, z], [x2, y, z], r, n)
    const post = (c, x, y1, y2, z, r, n = 12) => pipe(c, [x, y1, z], [x, y2, z], r, n)
    part('block')
    box(slate, [0, 0.04, 0], [1.66, 0.635, 0.75])
    for (let s of sides)
      for (let j = 0; j < 5; j++)
        box(steel, [j * 0.398 - 0.796, 0.065, s * 0.388], [0.036, 0.552, 0.053], -0.085)
    for (let i = 0; i < 4; i++) {
      const x = (i - 1.5) * 0.396,
        h = i === 0 || i === 3 ? 0.27 : 0.115
      part('block')
      post(black, x, 0.35, 0.37, 0, 0.183, 24)
      ring(bright, [x, 0.372, 0], [0, 1, 0], 0.18, 0.011, 26)
      part('piston', [0, 0.62, 0.11])
      post(steel, x, h - 0.176, h, 0, 0.154, 24)
      for (let j = 0; j < 3; j++)
        ring(dark, [x, h - 0.021 - j * 0.025, 0], [0, 1, 0], 0.151, 0.008, 20)
      part('rod', [0, 0.18, 0.11])
      box(bright, [x, -0.13, 0], [0.063, 0.66, 0.085])
      for (const y of [-0.404, h - 0.15]) shaft(slate, x - 0.057, x + 0.057, y, 0, 0.076)
      part('crank', [0, -0.48, 0.12])
      shaft(slate, x - 0.09, x + 0.09, -0.385, 0, 0.122)
      shaft(steel, x - 0.115, x + 0.115, -0.47, 0, 0.076)
      for (let s of sides) {
        part('valve', [0, 1.045, 0.14 * s])
        post(steel, x, 0.39, 0.73, 0.157 * s, 0.017)
        post(dark, x, 0.38, 0.405, 0.157 * s, 0.077)
        for (let j = 0; j < 4; j++)
          ring(steel, [x, 0.585 + j * 0.034, 0.157 * s], [0, 1, 0], 0.045, 0.01, 10, 4)
        part('cam', [0, 1.43, 0.18 * s])
        shaft(dark, x - 0.061, x + 0.061, 0.726, 0.154 * s, 0.076)
        part(s === 1 ? 'manifold' : 'intake', [0, 0.44, 1.0 * s])
        const z = 0.282 * s
        tube(
          s === 1 ? copper : steel,
          [
            [x, 0.474, z],
            [x, 0.474, 0.514 * s],
            [x * 0.79, 0.36, 0.662 * s],
            [x * 0.57, 0.14, 0.716 * s],
          ],
          0.064,
          10,
        )
      }
      part('plug', [0, 1.75, -0.19])
      post(bright, x, 0.539, 1.018, 0, 0.041)
      post(black, x, 1.016, 1.124, 0, 0.066)
      part('inject', [0, 0.83, -0.91])
      post(orange, x, 0.477, 0.751, -0.501, 0.036)
      post(slate, x, 0.662, 0.764, -0.501, 0.056)
    }
    part('head', [0, 0.94, -0.47])
    box(steel, [0, 0.469, 0], [1.72, 0.198, 0.761])
    for (let i = 0; i < 9; i++) box(slate, [i * 0.198 - 0.79, 0.474, 0], [0.022, 0.162, 0.793])
    part('cover', [0, 1.96, 0.05])
    box(dark, [0, 0.842, 0], [1.789, 0.192, 0.758])
    for (let s of sides) {
      part('cam', [0, 1.43, 0.18 * s])
      shaft(steel, -0.89, 0.871, 0.726, 0.154 * s, 0.041)
      part('cover', [0, 1.96, 0.05])
      box(orange, [0, 0.95, s * 0.217], [1.695, 0.119, 0.227], 0, 0.65)
      for (let i = 0; i < 3; i++)
        box(bright, [0, 1.012, s * 0.217 + 0.047 * (i - 1)], [1.45, 0.013, 0.012])
    }
    part('crank', [0, -0.48, 0.12])
    shaft(bright, -1.01, 0.99, -0.408, 0, 0.055)
    part('oil', [0, -0.98, 0])
    box(steel, [0, -0.571, 0], [1.62, 0.086, 0.715])
    box(dark, [0.143, -0.71, 0], [1.195, 0.222, 0.65])
    post(orange, -0.692, -0.674, -0.277, 0.362, 0.105, 20)
    part('inject', [0, 0.83, -0.91])
    shaft(steel, -0.76, 0.72, 0.754, -0.498, 0.046)
    part('intake', [0, 0.44, -1])
    shaft(slate, -0.786, 0.681, 0.136, -0.713, 0.124, 22)
    part('manifold', [0, 0.44, 1])
    shaft(copper, -0.405, 0.68, 0.141, 0.72, 0.089)
    part('turbo', [0.51, 0.55, 1.036])
    pipe(slate, [0.64, 0.148, 0.572], [0.64, 0.148, 0.998], 0.199, 28)
    ring(steel, [0.64, 0.148, 0.927], Z, 0.186, 0.083, 28, 9)
    pipe(black, [0.64, 0.148, 0.994], [0.64, 0.148, 1.041], 0.097, 24)
    for (let i = 0; i < 8; i++)
      box(steel, [0.64, 0.148, 1.047], [0.174, 0.011, 0.026], (i * PI) / 8)
    tube(
      steel,
      [
        [0.787, 0.337, 0.926],
        [0.784, 0.636, 0.926],
        [0.554, 0.718, 0.801],
      ],
      0.07,
      12,
    )
    part('flywheel', [0.72, 0, 0])
    shaft(slate, 0.886, 0.999, -0.334, 0, 0.39, 36)
    ring(steel, [1, -0.334, 0], X, 0.351, 0.041, 32)
    part('pulley', [-0.44, 0.1, 0])
    for (let [y, z, r] of [
      [0.725, 0.154, 0.142],
      [0.725, -0.154, 0.142],
      [-0.403, 0, 0.188],
      [0.115, 0, 0.174],
    ]) {
      shaft(slate, -1.063, -0.937, y, z, r, 22)
      shaft(bright, -1.098, -1.064, y, z, r * 0.33)
      ring(black, [-1.025, y, z], X, r, 0.019)
    }
    for (let s of sides) pipe(black, [-1.04, -0.4, 0.19 * s], [-1.04, 0.725, 0.3 * s], 0.017)
    part('alternator', [-0.66, -0.22, 0.659])
    shaft(steel, -1.03, -0.612, -0.091, 0.645, 0.184, 22)
    for (let i = 0; i < 5; i++) ring(slate, [-0.991 + i * 0.069, -0.091, 0.645], X, 0.18, 0.012)
    shaft(dark, -1.093, -1.03, -0.091, 0.645, 0.085)
    part('pump', [-0.67, 0.26, -0.46])
    shaft(steel, -1.116, -0.695, 0.021, -0.502, 0.169)
    shaft(slate, -1.158, -1.118, 0.021, -0.502, 0.12)
    part('radiator', [-1.012, 0, 0])
    box(dark, [-1.408, 0.054, 0], [0.114, 1.128, 1.817])
    for (let i = 0; i < 20; i++) box(steel, [-1.47, -0.445 + i * 0.051, 0], [0.015, 0.014, 1.683])
    ring(black, [-1.508, 0.051, 0], X, 0.473, 0.033, 32)
    for (let i = 0; i < 8; i++) {
      const a = (PI * i) / 4
      pipe(
        slate,
        [-1.519, 0.051, 0],
        [-1.519, 0.051 + 0.376 * cos(a), 0.376 * sin(a)],
        0.056,
        8,
        0.086,
      )
    }
    shaft(black, -1.619, -1.47, 0.051, 0, 0.116)
    part('battery', [0.718, 0, -0.65])
    box(dark, [0.66, 0.16, -1.055], [0.649, 0.578, 0.451])
    box(black, [0.66, 0.449, -1.055], [0.67, 0.081, 0.471])
    for (let s of sides) post(s > 0 ? red : steel, 0.66 + s * 0.233, 0.494, 0.549, -1.055, 0.048)
    part('ecu', [0.683, 0.71, -0.775])
    box(steel, [0.669, 0.627, -1.069], [0.489, 0.123, 0.289])
    for (let i = 0; i < 7; i++) box(slate, [0.462 + i * 0.067, 0.708, -1.07], [0.018, 0.049, 0.28])
  }
  if (view === 'Interior') {
    const tan = 0xbd6943,
      leather = 0x914631
    part('floor', [0, -0.37, 0])
    box(dark, [0, 0.07, 0], [3.35, 0.138, 1.87])
    for (let s of sides) {
      part('floor', [0, -0.37, 0])
      box(black, [-0.862, 0.151, 0.475 * s], [1.02, 0.032, 0.733])
      for (const row of [0, 1]) {
        const x = row ? 1.015 : -0.155,
          z = s * 0.46,
          id = row ? 'rear' : 'seat'
        part(id, [row ? 0.57 : 0, row ? 0.32 : 0.55, s * 0.28])
        box(leather, [x, 0.309, z], [0.685, 0.304, 0.68], -0.03)
        box(tan, [x - 0.042, 0.467, z], [0.598, 0.091, 0.494], -0.056)
        box(leather, [x + 0.312, 0.802, z], [0.184, 0.89, 0.656], -0.227)
        box(tan, [x + 0.21, 0.813, z], [0.049, 0.73, 0.482], -0.227)
        for (let j = 0; j < 6; j++)
          box(leather, [x + 0.169 + 0.019 * j, 0.591 + 0.083 * j, z], [0.014, 0.012, 0.435], -0.227)
        for (const k of sides) {
          box(tan, [x + 0.224, 0.798, z + k * 0.293], [0.155, 0.783, 0.092], -0.23)
          box(tan, [x, 0.466, z + k * 0.29], [0.604, 0.112, 0.102], -0.071)
          pipe(steel, [x + 0.415, 1.181, z + k * 0.096], [x + 0.415, 1.32, z + k * 0.096], 0.016)
        }
        box(tan, [x + 0.436, 1.378, z], [0.175, 0.214, 0.399], -0.189)
        part('belt', [0.38, 0.47, s * 0.565])
        tube(
          black,
          [
            [x + 0.166, 1.148, z + 0.292 * s],
            [x + 0.031, 0.521, z - 0.273 * s],
            [x + 0.036, 0.479, z + 0.277 * s],
          ],
          0.028,
        )
        box(red, [x + 0.012, 0.506, z - 0.29 * s], [0.073, 0.089, 0.049])
      }
      part('trim', [0, 0, s * 0.912])
      box(slate, [0, 0.568, s * 0.936], [3.319, 0.787, 0.092])
      box(tan, [0.05, 0.65, s * 0.877], [3.166, 0.247, 0.041])
      box(black, [-0.061, 0.526, s * 0.816], [1.233, 0.083, 0.159])
      box(bright, [-0.564, 0.694, s * 0.845], [0.232, 0.034, 0.04])
      part('sound', [-0.33, 0.1, s * 0.48])
      pipe(black, [-1.099, 0.391, s * 0.852], [-1.099, 0.391, s * 0.925], 0.16, 24)
      ring(steel, [-1.099, 0.391, s * 0.846], [0, 0, 1], 0.153, 0.013)
    }
    part('dash', [-0.65, 0.27, 0])
    box(dark, [-1.382, 0.848, 0], [0.566, 0.438, 1.775], -0.083)
    box(tan, [-1.092, 0.789, 0], [0.049, 0.115, 1.7])
    part('cluster', [-0.299, 0.668, -0.201])
    box(black, [-1.059, 1.094, -0.449], [0.085, 0.307, 0.599], 0.175)
    for (const z of [-0.59, -0.318]) ring(ice, [-0.995, 1.083, z], [1, 0, 0], 0.094, 0.009)
    part('screen', [-0.079, 0.72, 0.145])
    box(black, [-1.005, 0.959, 0], [0.066, 0.388, 0.456], 0.123)
    box(0x2c6896, [-0.963, 0.965, 0], [0.022, 0.333, 0.416], 0.123, 1)
    for (let i = 0; i < 4; i++) box(ice, [-0.934, 0.883 + i * 0.05, 0], [0.015, 0.011, 0.257])
    part('vents', [-0.37, 0.31, 0.423])
    for (const z of [-0.779, 0.449, 0.773])
      for (let i = 0; i < 4; i++) box(bright, [-1.065, 0.884 + 0.033 * i, z], [0.067, 0.014, 0.182])
    part('wheel', [0.106, 0.797, -0.431])
    ring(black, [-0.755, 0.907, -0.465], [1, 0, 0], 0.26, 0.032, 38, 9)
    pipe(dark, [-1.091, 0.904, -0.465], [-0.71, 0.904, -0.465], 0.097, 20)
    box(steel, [-0.755, 0.914, -0.465], [0.049, 0.061, 0.497])
    box(dark, [-0.755, 0.779, -0.465], [0.047, 0.252, 0.051])
    part('console', [0.01, 0.33, 0])
    box(slate, [-0.343, 0.359, 0], [1.388, 0.427, 0.24])
    box(leather, [0.092, 0.632, 0], [0.556, 0.16, 0.233])
    part('shift', [0.002, 0.89, 0])
    pipe(steel, [-0.538, 0.542, 0], [-0.567, 0.744, 0], 0.028)
    ball(black, [-0.567, 0.751, 0], [0.061, 0.055, 0.057])
    part('pedals', [-0.49, 0.025, -0.303])
    for (let i = 0; i < 3; i++)
      box(steel, [-1.264, 0.351, -0.625 + i * 0.156], [0.054, 0.217, 0.104], 0.329)
  }
  return nodes.map((o) => {
    const coords = Float32Array.from(o.verts.flat()),
      faces = Uint32Array.from(o.faces)
    return { id: o.id, shift: o.shift, coords, faces, out: new Float32Array(o.verts.length * 6) }
  })
}
