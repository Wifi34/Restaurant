import express from 'express';
import { getSalesReport, getOccupancyReport } from '../controllers/reportController.js';
import { authMiddleware, roleMiddleware } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(authMiddleware);
router.use(roleMiddleware('admin'));

// Fetch reports
router.get('/sales', getSalesReport);
router.get('/occupancy', getOccupancyReport);

export default router;
