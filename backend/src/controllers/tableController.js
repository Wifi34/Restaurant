import db from '../config/db.js';
import { AppError } from '../middleware/errorMiddleware.js';

/**
 * Get all tables layout
 */
export const getTables = async (req, res, next) => {
  try {
    const result = await db.query('SELECT * FROM restaurant_tables ORDER BY table_number ASC');
    res.status(200).json({
      success: true,
      tables: result.rows
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Create a new table (Admin only)
 */
export const createTable = async (req, res, next) => {
  try {
    const { table_number, capacity, status, coordinate_x, coordinate_y } = req.body;

    if (!table_number || !capacity) {
      return next(new AppError('Please provide table number and seating capacity.', 400));
    }

    // Check duplicate table number
    const dupCheck = await db.query('SELECT * FROM restaurant_tables WHERE table_number = $1', [table_number]);
    if (dupCheck.rowCount > 0) {
      return next(new AppError(`Table number ${table_number} already exists.`, 409));
    }

    const insertResult = await db.query(
      'INSERT INTO restaurant_tables (table_number, capacity, status, coordinate_x, coordinate_y) VALUES ($1, $2, $3, $4, $5) RETURNING *',
      [parseInt(table_number), parseInt(capacity), status || 'available', coordinate_x || 0, coordinate_y || 0]
    );

    res.status(201).json({
      success: true,
      message: `Table ${table_number} created successfully.`,
      table: insertResult.rows[0]
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Update an existing table details or coordinate coordinates (Admin/Waiter)
 */
export const updateTable = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { table_number, capacity, status, coordinate_x, coordinate_y } = req.body;

    // Check if table exists
    const checkTable = await db.query('SELECT * FROM restaurant_tables WHERE id = $1', [id]);
    if (checkTable.rowCount === 0) {
      return next(new AppError('Table not found.', 404));
    }

    let result;
    if (status !== undefined && table_number === undefined && capacity === undefined && coordinate_x === undefined) {
      // Just update status (e.g. occupied / available)
      result = await db.query(
        'UPDATE restaurant_tables SET status = $1 WHERE id = $2 RETURNING *',
        [status, id]
      );
    } else if (coordinate_x !== undefined && coordinate_y !== undefined && status === undefined && capacity === undefined) {
      // Just update grid coordinates for graphical placement
      result = await db.query(
        'UPDATE restaurant_tables SET coordinate_x = $1, coordinate_y = $2 WHERE id = $3 RETURNING *',
        [coordinate_x, coordinate_y, id]
      );
    } else {
      // Update full details
      result = await db.query(
        'UPDATE restaurant_tables SET table_number = $1, capacity = $2, status = $3, coordinate_x = $4, coordinate_y = $5 WHERE id = $6 RETURNING *',
        [
          parseInt(table_number || checkTable.rows[0].table_number),
          parseInt(capacity || checkTable.rows[0].capacity),
          status || checkTable.rows[0].status,
          parseInt(coordinate_x !== undefined ? coordinate_x : checkTable.rows[0].coordinate_x),
          parseInt(coordinate_y !== undefined ? coordinate_y : checkTable.rows[0].coordinate_y),
          id
        ]
      );
    }

    // Broadcast table layout state changes to all listening sockets via server.js integration
    if (req.app.get('io')) {
      req.app.get('io').emit('table:update', result.rows[0]);
    }

    res.status(200).json({
      success: true,
      message: `Table ${result.rows[0].table_number} updated.`,
      table: result.rows[0]
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Remove a table from layout (Admin only)
 */
export const deleteTable = async (req, res, next) => {
  try {
    const { id } = req.params;

    const checkTable = await db.query('SELECT * FROM restaurant_tables WHERE id = $1', [id]);
    if (checkTable.rowCount === 0) {
      return next(new AppError('Table not found.', 404));
    }

    if (db.isDemoMode()) {
      const memoryDb = db.getMemoryDb();
      memoryDb.restaurant_tables = memoryDb.restaurant_tables.filter(t => t.id !== parseInt(id));
    } else {
      await db.query('DELETE FROM restaurant_tables WHERE id = $1', [id]);
    }

    res.status(200).json({
      success: true,
      message: `Table ${checkTable.rows[0].table_number} deleted.`
    });
  } catch (err) {
    next(err);
  }
};
