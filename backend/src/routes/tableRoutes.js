import express from 'express';
import { getTables, createTable, updateTable, deleteTable } from '../controllers/tableController.js';
import { authMiddleware, roleMiddleware } from '../middleware/authMiddleware.js';

const router = express.Router();

// Fetch tables layout is public or logged-in users
router.get('/', authMiddleware, getTables);

// Modify layouts
router.post('/', authMiddleware, roleMiddleware('admin'), createTable);
router.put('/:id', authMiddleware, roleMiddleware('admin', 'waiter'), updateTable);
router.delete('/:id', authMiddleware, roleMiddleware('admin'), deleteTable);

export default router;
