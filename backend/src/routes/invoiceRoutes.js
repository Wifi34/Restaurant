import express from 'express';
import { getInvoices, createInvoice, payInvoice } from '../controllers/invoiceController.js';
import { authMiddleware, roleMiddleware } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(authMiddleware);
router.use(roleMiddleware('admin', 'waiter'));

// Query billing registers & generate sheets
router.get('/', getInvoices);
router.post('/', createInvoice);

// Payment settlement
router.put('/:id/pay', payInvoice);

export default router;
