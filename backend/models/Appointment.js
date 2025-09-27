const mongoose = require('mongoose');


const AppointmentSchema = new mongoose.Schema({
raw_text: { type: String, required: true },
ocr_confidence: { type: Number, default: null },
entities: {
date_phrase: String,
time_phrase: String,
department: String
},
entities_confidence: { type: Number, default: null },
normalized: {
date: String, // YYYY-MM-DD
time: String, // HH:mm
tz: { type: String, default: 'Asia/Kolkata' },
datetime_iso: String
},
normalization_confidence: { type: Number, default: null },
status: { type: String, enum: ['ok','needs_clarification'], default: 'needs_clarification' },
created_at: { type: Date, default: Date.now }
});


module.exports = mongoose.model('Appointment', AppointmentSchema);