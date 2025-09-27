const express = require('express');
const router = express.Router();
const upload = require('../middleware/upload');
const parseController = require('../controllers/parseController');


// POST /api/parse -> accepts form-data (image) or JSON { text }
router.post('/', upload.single('image'), parseController.handleParse);


module.exports = router;