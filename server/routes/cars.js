const express = require('express');
const router = express.Router();
const {
  getAllCars,
  addCar,
  updateCar,
  deleteCar,
  getCarPricing,
  getCarsWithAlerts
} = require('../controllers/carController');const { auth } = require('../middleware/authMiddleware');

router.get('/', auth, getAllCars);
router.get('/:id/pricing', auth, getCarPricing);
router.get('/alerts', auth, getCarsWithAlerts);  // newly added one


router.post('/', auth, addCar);
router.put('/:id', auth, updateCar);
router.delete('/:id', auth, deleteCar);

module.exports = router;