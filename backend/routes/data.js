const express = require('express')
const router = express.Router()
const dataController = require('../controllers/dataController')
const { verifyToken } = require('../middleware/authMiddleware')

// All authenticated users can read everything
router.get('/pillars',     verifyToken, dataController.getPillars)
router.get('/sections',    verifyToken, dataController.getSections)
router.get('/boreholes',   verifyToken, dataController.getBoreholes)

// All authenticated users can edit their role-specific columns
router.put('/pillars/:id', verifyToken, dataController.updatePillar)

module.exports = router
