const express = require('express');
const router = express.Router();
const appointmentController = require('../controllers/appointmentController');


// save finalized appointment
router.post('/', appointmentController.createAppointment);
// get appointments (basic)
router.get('/', appointmentController.listAppointments);


module.exports = router;