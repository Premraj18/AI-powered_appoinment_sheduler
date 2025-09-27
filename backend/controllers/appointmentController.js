const Appointment = require('../models/Appointment');


exports.createAppointment = async (req, res) => {
    try {
        const payload = req.body;
        if (!payload.raw_text || !payload.normalized || !payload.entities) {
            return res.status(400).json({ error: 'Incomplete appointment payload' });
        }


        const appt = new Appointment({
            raw_text: payload.raw_text,
            ocr_confidence: payload.ocr_confidence,
            entities: payload.entities,
            entities_confidence: payload.entities_confidence,
            normalized: payload.normalized,
            normalization_confidence: payload.normalization_confidence,
            status: payload.status || 'ok'
        });
        await appt.save();
        res.json({ status: 'saved', id: appt._id });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: err.message });
    }
};


exports.listAppointments = async (req, res) => {
    try {
        const items = await Appointment.find().sort({ created_at: -1 }).limit(100);
        res.json(items);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: err.message });
    }
};