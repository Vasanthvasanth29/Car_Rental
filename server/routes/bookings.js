const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const {
    getAllBookings,
    updateBookingStatus,
    updatePaymentStatus,
    updateBookingDetails,
    updateCharges,
    addBooking,
    getBookingById,
    getInvoiceById,
    getDailyBookingStats,
    getTopVehicles
} = require('../controllers/bookingController');
const { auth } = require('../middleware/authMiddleware');

const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, path.join(__dirname, '../uploads')),
    filename: (req, file, cb) => {
        const prefix = file.fieldname === 'car_images' ? 'img' : 'vid';
        cb(null, `${prefix}_${Date.now()}${path.extname(file.originalname)}`);
    }
});

const upload = multer({ storage });
const multiUpload = upload.fields([
    { name: 'car_images', maxCount: 10 },
    { name: 'car_videos', maxCount: 5 }
]);

router.get('/stats/daily', auth, getDailyBookingStats);
router.get('/stats/top-vehicles', auth, getTopVehicles);
router.get('/', auth, getAllBookings);
router.get('/:id', auth, getBookingById);
router.patch('/:id/status', auth, updateBookingStatus);
router.patch('/:id/payment', auth, updatePaymentStatus);
router.post('/', auth, multiUpload, addBooking);
router.get("/invoice/:id", auth, getInvoiceById);

// 🚀 FIXED: Added express.json() to parse the autosave payload properly
// 🚀 FIXED: Placed strictly ABOVE the regular /:id route to prevent conflicts
router.put('/:id/charges', auth, express.json(), updateCharges);

// Regular full update route
router.put('/:id', auth, multiUpload, updateBookingDetails);

module.exports = router;