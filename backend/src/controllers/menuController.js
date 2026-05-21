import db from '../config/db.js';
import { AppError } from '../middleware/errorMiddleware.js';

/**
 * Fetch all available menu items
 */
export const getMenuItems = async (req, res, next) => {
  try {
    const result = await db.query('SELECT * FROM menu_items WHERE is_available = true ORDER BY category, name ASC');
    res.status(200).json({
      success: true,
      menu: result.rows
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Add a new dish to the menu (Admin only)
 */
export const createMenuItem = async (req, res, next) => {
  try {
    const { name, description, price, category, image_url } = req.body;

    if (!name || price === undefined || !category) {
      return next(new AppError('Please provide name, price, and category.', 400));
    }

    // Check duplicate menu item name
    const dupCheck = await db.query('SELECT * FROM menu_items WHERE name = $1 AND is_available = true', [name]);
    if (dupCheck.rowCount > 0) {
      return next(new AppError(`A menu item named "${name}" already exists.`, 409));
    }

    const insertResult = await db.query(
      'INSERT INTO menu_items (name, description, price, category, image_url) VALUES ($1, $2, $3, $4, $5) RETURNING *',
      [name, description || '', parseFloat(price), category, image_url || 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=500']
    );

    res.status(201).json({
      success: true,
      message: `Menu item "${name}" created successfully.`,
      menuItem: insertResult.rows[0]
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Update an existing menu item (Admin only)
 */
export const updateMenuItem = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { name, description, price, category, image_url, is_available } = req.body;

    const checkItem = await db.query('SELECT * FROM menu_items WHERE id = $1', [id]);
    if (checkItem.rowCount === 0) {
      return next(new AppError('Menu item not found.', 404));
    }

    let result;
    if (db.isDemoMode()) {
      const memoryDb = db.getMemoryDb();
      const idx = memoryDb.menu_items.findIndex(m => m.id === parseInt(id));
      if (idx !== -1) {
        memoryDb.menu_items[idx] = {
          ...memoryDb.menu_items[idx],
          name: name !== undefined ? name : memoryDb.menu_items[idx].name,
          description: description !== undefined ? description : memoryDb.menu_items[idx].description,
          price: price !== undefined ? parseFloat(price) : memoryDb.menu_items[idx].price,
          category: category !== undefined ? category : memoryDb.menu_items[idx].category,
          image_url: image_url !== undefined ? image_url : memoryDb.menu_items[idx].image_url,
          is_available: is_available !== undefined ? is_available : memoryDb.menu_items[idx].is_available
        };
        result = { rows: [memoryDb.menu_items[idx]] };
      }
    } else {
      result = await db.query(
        'UPDATE menu_items SET name = $1, description = $2, price = $3, category = $4, image_url = $5, is_available = $6 WHERE id = $7 RETURNING *',
        [
          name !== undefined ? name : checkItem.rows[0].name,
          description !== undefined ? description : checkItem.rows[0].description,
          price !== undefined ? parseFloat(price) : checkItem.rows[0].price,
          category !== undefined ? category : checkItem.rows[0].category,
          image_url !== undefined ? image_url : checkItem.rows[0].image_url,
          is_available !== undefined ? is_available : checkItem.rows[0].is_available,
          id
        ]
      );
    }

    res.status(200).json({
      success: true,
      message: `Menu item updated successfully.`,
      menuItem: result.rows[0]
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Remove a menu item (soft delete - sets is_available = false) (Admin only)
 */
export const deleteMenuItem = async (req, res, next) => {
  try {
    const { id } = req.params;

    const checkItem = await db.query('SELECT * FROM menu_items WHERE id = $1', [id]);
    if (checkItem.rowCount === 0) {
      return next(new AppError('Menu item not found.', 404));
    }

    if (db.isDemoMode()) {
      const memoryDb = db.getMemoryDb();
      const idx = memoryDb.menu_items.findIndex(m => m.id === parseInt(id));
      if (idx !== -1) memoryDb.menu_items[idx].is_available = false;
    } else {
      await db.query('UPDATE menu_items SET is_available = false WHERE id = $1', [id]);
    }

    res.status(200).json({
      success: true,
      message: `Menu item "${checkItem.rows[0].name}" removed from the menu.`
    });
  } catch (err) {
    next(err);
  }
};
