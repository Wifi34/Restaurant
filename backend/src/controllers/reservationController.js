import db from '../config/db.js';
import { AppError } from '../middleware/errorMiddleware.js';

/**
 * Fetch all reservations (Customers see personal bookings; Admins/Waiters see everything)
 */
export const getReservations = async (req, res, next) => {
  try {
    let result;
    if (req.user.role === 'customer') {
      result = await db.query(
        'SELECT r.*, t.table_number FROM reservations r LEFT JOIN restaurant_tables t ON r.table_id = t.id WHERE r.customer_id = $1 ORDER BY r.reservation_date DESC, r.reservation_time DESC',
        [req.user.id]
      );
    } else {
      // Admin, Waiter, Kitchen see all
      result = await db.query(
        `SELECT r.*, t.table_number, u.name as customer_name, u.email as customer_email 
         FROM reservations r 
         LEFT JOIN restaurant_tables t ON r.table_id = t.id 
         LEFT JOIN users u ON r.customer_id = u.id 
         ORDER BY r.reservation_date DESC, r.reservation_time DESC`
      );
    }

    res.status(200).json({
      success: true,
      reservations: result.rows
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Book a new table reservation
 */
export const createReservation = async (req, res, next) => {
  try {
    const { table_id, reservation_date, reservation_time, party_size, notes } = req.body;

    if (!reservation_date || !reservation_time || !party_size) {
      return next(new AppError('Please provide reservation date, time, and party size.', 400));
    }

    const customerId = req.user.id;

    // Check if table is specified and available
    let targetTableId = table_id || null;
    if (targetTableId) {
      const tableCheck = await db.query('SELECT * FROM restaurant_tables WHERE id = $1', [targetTableId]);
      if (tableCheck.rowCount === 0) {
        return next(new AppError('Table not found.', 404));
      }
      if (tableCheck.rows[0].status === 'occupied') {
        return next(new AppError('Table is currently occupied. Please choose another table or leave blank.', 400));
      }
      if (tableCheck.rows[0].capacity < parseInt(party_size)) {
        return next(new AppError(`Selected table capacity is ${tableCheck.rows[0].capacity}, which is too small for ${party_size} guests.`, 400));
      }
    }

    // Save reservation
    const insertResult = await db.query(
      'INSERT INTO reservations (customer_id, table_id, reservation_date, reservation_time, party_size, status, notes) VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *',
      [customerId, targetTableId, reservation_date, reservation_time, parseInt(party_size), 'pending', notes || '']
    );

    const newRes = insertResult.rows[0];

    // Real-time notification broadcast to Admin
    if (req.app.get('io')) {
      req.app.get('io').emit('reservation:new', {
        ...newRes,
        customer_name: req.user.name
      });
    }

    res.status(201).json({
      success: true,
      message: 'Reservation requested successfully. Waiting for admin approval.',
      reservation: newRes
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Approve, reject, or assign a table to a reservation (Admin/Waiter only)
 */
export const updateReservation = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status, table_id } = req.body;

    if (!status || !['pending', 'approved', 'rejected', 'cancelled', 'completed'].includes(status)) {
      return next(new AppError('Please provide a valid reservation status.', 400));
    }

    // Check reservation exists
    const checkRes = await db.query('SELECT * FROM reservations WHERE id = $1', [id]);
    if (checkRes.rowCount === 0) {
      return next(new AppError('Reservation not found.', 404));
    }

    const reservation = checkRes.rows[0];
    let finalTableId = table_id !== undefined ? table_id : reservation.table_id;

    // Check table capacity and availability if status is approved
    if (status === 'approved') {
      if (!finalTableId) {
        return next(new AppError('Please assign a table to approve the reservation.', 400));
      }
      
      const tableCheck = await db.query('SELECT * FROM restaurant_tables WHERE id = $1', [finalTableId]);
      if (tableCheck.rowCount === 0) {
        return next(new AppError('Assigned table not found.', 404));
      }
      
      if (tableCheck.rows[0].capacity < reservation.party_size) {
        return next(new AppError(`Seating capacity of Table ${tableCheck.rows[0].table_number} is too small for ${reservation.party_size} guests.`, 400));
      }
    }

    let result;
    if (db.isDemoMode()) {
      const memoryDb = db.getMemoryDb();
      const idx = memoryDb.reservations.findIndex(r => r.id === parseInt(id));
      if (idx !== -1) {
        memoryDb.reservations[idx].status = status;
        memoryDb.reservations[idx].table_id = finalTableId ? parseInt(finalTableId) : null;
        
        // Update table status
        if (status === 'approved' && finalTableId) {
          const tIdx = memoryDb.restaurant_tables.findIndex(t => t.id === parseInt(finalTableId));
          if (tIdx !== -1) memoryDb.restaurant_tables[tIdx].status = 'reserved';
        }
        if (status === 'completed' && finalTableId) {
          const tIdx = memoryDb.restaurant_tables.findIndex(t => t.id === parseInt(finalTableId));
          if (tIdx !== -1) memoryDb.restaurant_tables[tIdx].status = 'available';
        }

        result = { rows: [memoryDb.reservations[idx]] };
      }
    } else {
      // SQL updates
      result = await db.query(
        'UPDATE reservations SET status = $1, table_id = $2 WHERE id = $3 RETURNING *',
        [status, finalTableId, id]
      );

      // Auto update table status based on reservation approval
      if (status === 'approved' && finalTableId) {
        await db.query("UPDATE restaurant_tables SET status = 'reserved' WHERE id = $1", [finalTableId]);
      } else if (status === 'completed' && finalTableId) {
        await db.query("UPDATE restaurant_tables SET status = 'available' WHERE id = $1", [finalTableId]);
      }
    }

    const updatedRes = result.rows[0];

    // Real-time WebSocket sync to the client
    if (req.app.get('io')) {
      req.app.get('io').emit('reservation:update', updatedRes);
    }

    res.status(200).json({
      success: true,
      message: `Reservation status updated to ${status}.`,
      reservation: updatedRes
    });
  } catch (err) {
    next(err);
  }
};
