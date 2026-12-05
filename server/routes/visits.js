const express = require('express')
const router = express.Router()
const { authenticate, authorize } = require('../middleware/auth')
const { recordVisit, getVisits } = require('../controllers/visitController')

router.post('/', recordVisit)

router.get('/', authenticate, authorize('admin'), getVisits)

module.exports = router
