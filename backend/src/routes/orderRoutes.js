import express from 'express';
import { getOrders, getOrderById, createOrder, updateOrderStatus, updateOrderItemStatus } from '../controllers/orderController.js';
import { authMiddleware, roleMiddleware } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(authMiddleware);

// Retrieve & create tickets
router.get('/', getOrders);
router.get('/:id', getOrderById);
router.post('/', createOrder);

// Modify active preparation levels
router.put('/:id', roleMiddleware('admin', 'waiter', 'kitchen'), updateOrderStatus);
router.put('/items/:orderItemId', roleMiddleware('admin', 'kitchen'), updateOrderItemStatus);

export default router;
