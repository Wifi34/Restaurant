import express from 'express';
import { getMenuItems, createMenuItem, updateMenuItem, deleteMenuItem } from '../controllers/menuController.js';
import { authMiddleware, roleMiddleware } from '../middleware/authMiddleware.js';

const router = express.Router();

// Publicly read the menu
router.get('/', getMenuItems);

// Administrative operations
router.post('/', authMiddleware, roleMiddleware('admin'), createMenuItem);
router.put('/:id', authMiddleware, roleMiddleware('admin'), updateMenuItem);
router.delete('/:id', authMiddleware, roleMiddleware('admin'), deleteMenuItem);

export default router;
