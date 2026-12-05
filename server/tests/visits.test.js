const request = require('supertest')
const app = require('../app')
const { createUser, tokenFor } = require('./helpers/auth')
const { Visitor, VisitDay, VisitSalt } = require('../models/Visit')

const BROWSER = 'Mozilla/5.0 (X11; Linux x86_64) Firefox/140.0'

describe('Visits', () => {
  describe('POST /api/visits', () => {
    it('counts a visitor once per day and stores no IP address', async () => {
      await request(app).post('/api/visits').set('User-Agent', BROWSER).expect(204)
      await request(app).post('/api/visits').set('User-Agent', BROWSER).expect(204)

      const days = await VisitDay.find()
      expect(days).toHaveLength(1)
      expect(days[0].visitors).toBe(1)

      const visitors = await Visitor.find().lean()
      expect(visitors).toHaveLength(1)
      expect(JSON.stringify(visitors)).not.toMatch(/127\.0\.0\.1|::1|Firefox/)
      expect(visitors[0].hash).toMatch(/^[0-9a-f]{64}$/)
      expect(await VisitSalt.countDocuments()).toBe(1)
    })

    it('counts different browsers as different visitors', async () => {
      await request(app).post('/api/visits').set('User-Agent', BROWSER).expect(204)
      await request(app).post('/api/visits').set('User-Agent', 'Mozilla/5.0 (iPhone) Safari/605').expect(204)
      expect((await VisitDay.findOne()).visitors).toBe(2)
    })

    it('ignores bots and visitors who ask not to be tracked', async () => {
      await request(app).post('/api/visits').set('User-Agent', 'Googlebot/2.1').expect(204)
      await request(app).post('/api/visits').set('User-Agent', BROWSER).set('DNT', '1').expect(204)
      await request(app).post('/api/visits').set('User-Agent', BROWSER).set('Sec-GPC', '1').expect(204)
      expect(await VisitDay.countDocuments()).toBe(0)
    })
  })

  describe('GET /api/visits', () => {
    let adminToken
    let userToken

    beforeEach(async () => {
      adminToken = tokenFor(await createUser({ email: 'admin@test.com', role: 'admin' }))
      userToken = tokenFor(await createUser({ email: 'user@test.com', role: 'user' }))
    })

    it('is admin only', async () => {
      await request(app).get('/api/visits').expect(401)
      await request(app).get('/api/visits').set('Authorization', `Bearer ${userToken}`).expect(403)
    })

    it('returns one entry per day, filling days without visits with zero', async () => {
      await request(app).post('/api/visits').set('User-Agent', BROWSER)
      const res = await request(app)
        .get('/api/visits?days=7')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200)

      expect(res.body.data).toHaveLength(7)
      expect(res.body.data[0].visitors).toBe(1)
      expect(res.body.data.slice(1).every((d) => d.visitors === 0)).toBe(true)
      expect(res.body.data[0].day > res.body.data[1].day).toBe(true)
      expect(res.body.total).toBe(1)
    })
  })
})
