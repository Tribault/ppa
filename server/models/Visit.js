const mongoose = require('mongoose')

// Privacy-friendly visit counting (no cookies, no IP addresses stored).
//
// - VisitSalt: one random salt per day, deleted automatically after 2 days.
// - Visitor:   anonymous hash of (salt + IP + browser) for today, deleted after
//              2 days. Once the salt is gone, a hash can't be linked to anyone.
// - VisitDay:  the only thing kept long-term: the number of unique visitors per day.

const visitSaltSchema = new mongoose.Schema({
  day: { type: String, required: true, unique: true },
  salt: { type: String, required: true },
  createdAt: { type: Date, default: Date.now, expires: 60 * 60 * 48 },
})

const visitorSchema = new mongoose.Schema({
  day: { type: String, required: true },
  hash: { type: String, required: true },
  createdAt: { type: Date, default: Date.now, expires: 60 * 60 * 48 },
})
visitorSchema.index({ day: 1, hash: 1 }, { unique: true })

const visitDaySchema = new mongoose.Schema({
  day: { type: String, required: true, unique: true },
  visitors: { type: Number, default: 0 },
})

module.exports = {
  VisitSalt: mongoose.model('VisitSalt', visitSaltSchema),
  Visitor: mongoose.model('Visitor', visitorSchema),
  VisitDay: mongoose.model('VisitDay', visitDaySchema),
}
