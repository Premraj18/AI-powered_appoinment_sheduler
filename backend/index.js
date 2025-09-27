const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const multer = require('multer');
const path = require('path');
require('dotenv').config();


const {connectdb} = require('./config/db');
const parseRoutes = require('./routes/parseRoutes');
const appointmentRoutes = require('./routes/appointementRoutes');


const app = express();
app.use(cors());
app.use(express.json());


// connect to DB
connectdb();


// static uploads (optional)
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));


// routes
app.use('/api/parse', parseRoutes);
app.use('/api/appointments', appointmentRoutes);


const PORT = process.env.PORT || 4000;
app.listen(PORT, () => console.log(`Server running on :${PORT}`));