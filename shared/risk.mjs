export function model() {
  const categories = [
    'Braking',
    'Electronics',
    'Raw materials',
    'Powertrain',
    'Body & glass',
    'Spare parts',
    'Batteries',
    'Interiors',
  ]
  const groups = {
    Exterior: [
      ['shell', 'Body panels', 4],
      ['glass', 'Windscreen & windows', 4],
      ['hood', 'Bonnet', 4],
      ['rim', 'Alloy wheels', 2],
      ['tyre', 'Tyres', 5],
      ['brake', 'Brake discs', 0],
      ['caliper', 'Brake calipers', 0],
      ['headlight', 'LED headlamps', 1],
      ['tail', 'Tail lamps', 1],
      ['mirror', 'Side mirrors', 4],
      ['grille', 'Grille & intakes', 5],
      ['bumper', 'Bumpers & splitter', 4],
      ['spoiler', 'Rear spoiler', 4],
      ['exhaust', 'Exhaust finishers', 5],
    ],
    Engine: [
      ['block', 'Cylinder block', 2],
      ['head', 'Cylinder head', 3],
      ['piston', 'Pistons', 3],
      ['rod', 'Connecting rods', 5],
      ['crank', 'Crankshaft', 3],
      ['cam', 'Camshafts', 3],
      ['valve', 'Valves & springs', 5],
      ['cover', 'Cam cover', 3],
      ['plug', 'Ignition coils & plugs', 1],
      ['inject', 'Fuel injectors', 3],
      ['intake', 'Intake manifold', 3],
      ['manifold', 'Exhaust manifold', 3],
      ['turbo', 'Turbocharger', 3],
      ['oil', 'Oil sump & filter', 5],
      ['pulley', 'Timing drive', 5],
      ['alternator', 'Alternator', 1],
      ['pump', 'Water pump', 5],
      ['radiator', 'Radiator & fan', 5],
      ['battery', '12 V battery', 6],
      ['ecu', 'Engine control unit', 1],
      ['flywheel', 'Flywheel', 3],
    ],
    Interior: [
      ['seat', 'Front seats', 7],
      ['rear', 'Rear bench', 7],
      ['belt', 'Seat belts', 7],
      ['wheel', 'Steering wheel', 7],
      ['dash', 'Dashboard', 7],
      ['cluster', 'Instrument cluster', 1],
      ['screen', 'Infotainment display', 1],
      ['console', 'Centre console', 7],
      ['shift', 'Gear selector', 5],
      ['vents', 'Climate vents', 7],
      ['pedals', 'Pedal assembly', 5],
      ['trim', 'Door trim', 7],
      ['sound', 'Speakers', 1],
      ['floor', 'Carpet & floor mats', 7],
    ],
  }
  const products = Object.entries(groups).flatMap(([group, parts]) =>
    parts.map(([id, label, index]) => ({ group, id, label, index })),
  )
  const product = (id) => products.find((p) => p.id === id)
  function exampleProducts(i) {
    const match = products.filter((p) => p.index === i % 8),
      n = Math.floor(i / 8)
    return Array.from(
      new Set([match[n % match.length].id, match[(n + 1) % match.length].id]),
    ).sort()
  }
  function supplied(s) {
    if (Array.isArray(s.products)) return s.products
    const n = Number(String(s.reg).replace(/^APX-/, '')) - 24001
    if (
      Number.isInteger(n) &&
      n >= 0 &&
      n < 224 &&
      s.reg === 'APX-' + (24001 + n) &&
      s.email === `team${n + 1}@example.invalid`
    )
      return exampleProducts(n)
    return []
  }
  const docs = {
    gst: 'GST registration',
    licence: 'Business licence',
    cert: 'Mandatory certification',
  }
  const states = ['Missing', 'Submitted', 'Verified'],
    financials = ['Stable', 'Watch', 'Distressed'],
    compliances = ['Compliant', 'Partial', 'Failed']
  const statuses = ['Pending', 'Documents requested', 'Approved', 'Rejected']
  const day = (offset = 0) =>
    new Date(Date.now() + 19800000 + offset * 86400000).toISOString().slice(0, 10)
  function check(ok, message = 'Invalid request.', code = 400) {
    if (!ok) throw Object.assign(new Error(message), { code })
  }
  function clean(x, label, max = 100, min = 1) {
    check(
      typeof x === 'string' &&
        x.trim().length >= min &&
        x.trim().length <= max &&
        !/[\u0000-\u0008\u000b-\u001f]/.test(x.replace(/\r/g, '')),
      `Check ${label} (${min}–${max} characters).`,
    )
    return x.trim()
  }
  function validate(x) {
    check(x && typeof x === 'object')
    const y = {}
    const ids = supplied(x)
    check(
      (x.products === undefined || Array.isArray(x.products)) &&
        ids.length <= products.length &&
        ids.every((id) => product(id)),
      'Select valid vehicle components.',
    )
    y.products = [...new Set(ids)].sort()
    for (const k of ['name', 'contact', 'location', 'email', 'phone', 'reg', 'certificate'])
      y[k] = clean(x[k], k, 100, 2)
    y.reg = y.reg.toUpperCase()
    check(
      /^[A-Z0-9][A-Z0-9-]{3,39}$/.test(y.reg),
      'Use 4–40 letters, digits or hyphens for registration.',
    )
    check(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(y.email), 'Enter a valid business email.')
    check(
      /^\+?[\d ()-]+$/.test(y.phone) && /^\d{7,15}$/.test(y.phone.replace(/\D/g, '')),
      'Enter a valid phone number.',
    )
    for (const [k, options] of Object.entries({
      category: categories,
      finance: financials,
      compliance: compliances,
      gst: states,
      licence: states,
      cert: states,
    })) {
      check(options.includes(x[k]), 'Choose a valid ' + k + '.')
      y[k] = x[k]
    }
    for (const [k, max] of [
      ['delivery', 100],
      ['quality', 5],
      ['complaints', 9999],
    ]) {
      check(
        Number.isInteger(x[k]) && x[k] >= (k === 'quality' ? 1 : 0) && x[k] <= max,
        'Check ' + k + '.',
      )
      y[k] = x[k]
    }
    y.expiry =
      y.cert === 'Missing'
        ? ''
        : clean(x.expiry || '', 'expiry', 10, y.cert === 'Verified' ? 10 : 0)
    if (y.expiry)
      check(
        /^\d{4}-\d\d-\d\d$/.test(y.expiry) &&
          Number.isFinite(Date.parse(y.expiry)) &&
          new Date(y.expiry).toISOString().slice(0, 10) === y.expiry,
        'Enter a valid expiry date.',
      )
    return y
  }
  function assess(x, today = day()) {
    const factors = [],
      blocks = []
    const add = (reason, points, fix, block = false) => {
      factors.push({ reason, points, fix })
      if (block) blocks.push(fix)
    }
    for (const [k, label] of Object.entries(docs)) {
      if (x[k] === 'Missing')
        add(
          label + ' missing',
          k === 'cert' ? 60 : 30,
          'Obtain and verify ' + label.toLowerCase() + '.',
          true,
        )
      else if (k === 'cert' && x.expiry && x.expiry < today)
        add('Certification expired', 60, 'Verify a renewed certificate.', true)
      else if (x[k] !== 'Verified')
        add(label + ' awaiting review', 10, 'Verify ' + label.toLowerCase() + '.', true)
      else if (k === 'cert' && !x.expiry)
        add('No expiry date', 60, 'Record certificate validity.', true)
    }
    if (x.delivery < 95)
      add(
        `${x.delivery}% on-time delivery`,
        x.delivery < 75 ? 35 : x.delivery < 85 ? 22 : 10,
        'Agree a recovery plan to reach 95% on time.',
      )
    if (x.quality < 5)
      add(
        `Quality rated ${x.quality}/5`,
        [0, 30, 22, 15, 8][x.quality],
        'Review inspection findings and retest quality.',
      )
    if (x.complaints)
      add(
        `${x.complaints} quality complaint${x.complaints === 1 ? '' : 's'} in 90 days`,
        Math.min(x.complaints * 8, 32),
        'Request corrective actions and monitor recurrence.',
      )
    if (x.finance !== 'Stable')
      add(
        'Financial stability · ' + x.finance,
        x.finance === 'Distressed' ? 30 : 12,
        'Review updated financial statements.',
      )
    if (x.compliance !== 'Compliant')
      add(
        'Compliance · ' + x.compliance,
        x.compliance === 'Failed' ? 60 : 20,
        'Resolve compliance exceptions.',
        true,
      )
    factors.sort((a, b) => b.points - a.points)
    const raw = factors.reduce((n, f) => n + f.points, 0),
      score = Math.min(100, raw),
      level = score >= 60 ? 'High' : score >= 25 ? 'Medium' : 'Low'
    if (level === 'High') blocks.push('Reduce risk below 60 before approval.')
    return { score, level, factors, blocks, raw }
  }
  const pending = (s) => statuses.slice(0, 2).includes(s.status)
  function transition(old, body, actor) {
    const { action, version } = body
    check(actor === 'manager' || actor === 'admin', 'Sign in first.', 401)
    if (old) check(old.version === version, 'This record changed. Refresh before continuing.', 409)
    let data,
      status = 'Pending',
      note = '',
      event
    if (action === 'save') {
      data = validate(body.data)
      if (old) check(JSON.stringify(data) !== JSON.stringify(validate(old)), 'No changes to save.')
      event = old ? 'Reassessed' : 'Registered'
      if (old) {
        const before = validate(old)
        const describe = (k, v) =>
          k === 'products' ? v.map((id) => product(id).label).join(', ') || 'none' : (v ?? '—')
        note = Object.keys(data)
          .filter((k) => JSON.stringify(before[k]) !== JSON.stringify(data[k]))
          .map((k) => k + ': ' + describe(k, before[k]) + ' to ' + describe(k, data[k]))
          .join(' · ')
      }
    } else {
      check(old, 'Supplier not found.', 404)
      check(actor === 'manager', 'Only a procurement manager can decide.', 403)
      check(pending(old), 'Reassess this supplier to start a new review.', 409)
      check(statuses.slice(1).includes(action), 'Unknown action.')
      data = validate(old)
      if (action === 'Approved')
        check(!assess(data).blocks.length, 'Resolve all approval blocks first.', 409)
      note = clean(body.note, 'decision reason', 800, 3)
      event = status = action
    }
    return { ...data, id: old?.id, version: (old?.version || 0) + 1, status, note, event, actor }
  }
  return {
    groups,
    products,
    product,
    supplied,
    categories,
    docs,
    states,
    financials,
    compliances,
    statuses,
    day,
    check,
    validate,
    assess,
    pending,
    transition,
  }
}
