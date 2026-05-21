import express from 'express';
import { getReservations, createReservation, updateReservation } from '../controllers/reservationController.js';
import { authMiddleware, roleMiddleware } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(authMiddleware);

// Bookings query & creation
router.get('/', getReservations);
router.post('/', createReservation);

// Administrative approvals
router.put('/:id', roleMiddleware('admin', 'waiter'), updateReservation);

export default router;
