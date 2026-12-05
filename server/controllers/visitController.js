const crypto = require('crypto')
const { VisitSalt, Visitor, VisitDay } = require('../models/Visit')

const BOT_UA = /bot|crawl|spider|slurp|preview|headless|lighthouse|monitor|curl|wget|python|axios|node-fetch/i

// Day in Paris time, as YYYY-MM-DD
function today() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris' }).format(new Date())
}

async function saltFor(day) {
  const existing = await VisitSalt.findOne({ day })
  if (existing) return existing.salt
  try {
    return (await VisitSalt.create({ day, salt: crypto.randomBytes(32).toString('hex') })).salt
  } catch (err) {
    if (err.code !== 11000) throw err
    // Another request created it at the same moment
    return (await VisitSalt.findOne({ day })).salt
  }
}

// POST /api/visits: called once per page load by the site
exports.recordVisit = async (req, res) => {
  try {
    const ua = req.get('user-agent') || ''
    if (!ua || BOT_UA.test(ua) || req.get('dnt') === '1' || req.get('sec-gpc') === '1') {
      return res.status(204).end()
    }

    const day = today()
    const salt = await saltFor(day)
    const hash = crypto.createHash('sha256').update(`${salt}|${req.ip}|${ua}`).digest('hex')

    try {
      await Visitor.create({ day, hash })
    } catch (err) {
      if (err.code === 11000) return res.status(204).end() // already counted today
      throw err
    }
    await VisitDay.updateOne({ day }, { $inc: { visitors: 1 } }, { upsert: true })
    res.status(204).end()
  } catch (err) {
    console.error('Visit tracking failed:', err.message)
    res.status(204).end()
  }
}

// GET /api/visits?days=30 (admin): unique visitors per day, most recent first,
// with zero for days without visits
exports.getVisits = async (req, res) => {
  const days = Math.min(Math.max(parseInt(req.query.days, 10) || 30, 1), 366)
  const end = new Date(`${today()}T12:00:00Z`)
  const list = []
  for (let i = 0; i < days; i++) {
    const d = new Date(end)
    d.setUTCDate(end.getUTCDate() - i)
    list.push(d.toISOString().slice(0, 10))
  }

  const stats = await VisitDay.find({ day: { $in: list } })
  const byDay = Object.fromEntries(stats.map((s) => [s.day, s.visitors]))
  const data = list.map((day) => ({ day, visitors: byDay[day] || 0 }))

  res.json({ data, total: data.reduce((sum, d) => sum + d.visitors, 0) })
}
