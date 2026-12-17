'use strict'
const { model } = require('../shared/risk.mjs')
const { categories, day, assess, validate } = model()
// All sample dates are relative to the first startup of this database.
module.exports = function seed(i) {
  const prefixes =
    'Aruna Veda Deccan Sterling Kavya Meridian Axon Vardhan Lumen Saffron Orion Trident Marut Kaveri Avani Indus Paragon Malabar Delta Raahi Strata Zenith Lotus Prava Nila Coast Rohan Terra'.split(
      ' ',
    )
  const cities = [
    'Pune',
    'Bengaluru',
    'Hosur',
    'Chennai',
    'Gurugram',
    'Sanand',
    'Nashik',
    'Noida',
    'Mysuru',
    'Vadodara',
    'Coimbatore',
  ]
  const suffix = [
    'Brake Systems',
    'Circuits',
    'Alloys',
    'Driveline',
    'Auto Glass',
    'Precision Parts',
    'Energy Cells',
    'Interiors',
  ]
  let j = i % 8,
    w = i % 13
  let x = {
    name: prefixes[Math.floor(i / 8)] + ' ' + suffix[j],
    reg: 'APX-' + (24001 + i),
    category: categories[j],
    location: cities[i % 11],
    contact: ['Kiran Rao', 'Meera Shah', 'Riya Das', 'Aman Jain', 'Asha S'][i % 5],
    phone: '+91 00000 ' + (10000 + i),
    email: `team${i + 1}@example.invalid`,
    certificate: j === 1 ? 'ISO 9001' : 'IATF 16949',
    gst: 'Verified',
    licence: 'Verified',
    cert: 'Verified',
    expiry: day(50 + i * 3),
    delivery: 99 - ((i * 7) % 12),
    quality: i % 3 ? 5 : 4,
    complaints: i % 5 === 3 ? 1 : 0,
    finance: 'Stable',
    compliance: 'Compliant',
  }
  if (w === 0) Object.assign(x, { cert: 'Missing', expiry: '', delivery: 97 })
  if (w === 1) Object.assign(x, { delivery: 89, quality: 4, complaints: 2 })
  if (w === 2) Object.assign(x, { gst: 'Submitted', licence: 'Missing' })
  if (w === 3) Object.assign(x, { delivery: 69, complaints: 4, finance: 'Watch' })
  if (w === 4 || i === 8) x.expiry = day(6 + (i % 19))
  if (w === 5) Object.assign(x, { compliance: 'Partial', finance: 'Watch' })
  if (w === 6) Object.assign(x, { cert: 'Verified', expiry: day(-7) })
  if (i === 4) Object.assign(x, { delivery: 99, quality: 5, complaints: 0 })
  let risk = assess(x),
    status =
      i < 3
        ? 'Pending'
        : w === 3
          ? 'Rejected'
          : w === 2
            ? 'Documents requested'
            : risk.blocks.length || i % 7 === 0
              ? 'Pending'
              : 'Approved'
  return {
    ...validate(x),
    status,
    version: 1,
    note:
      status === 'Documents requested'
        ? 'Supply the business licence and GST evidence.'
        : 'Illustrative supplier record.',
    actor: 'demo',
    event: status === 'Pending' ? 'Registered' : status,
  }
}
