import db from '../config/db.js';
import { AppError } from '../middleware/errorMiddleware.js';

/**
 * Get all historical invoices
 */
export const getInvoices = async (req, res, next) => {
  try {
    const result = await db.query(
      `SELECT i.*, u.name as customer_name, o.table_id, t.table_number 
       FROM invoices i 
       LEFT JOIN orders o ON i.order_id = o.id 
       LEFT JOIN restaurant_tables t ON o.table_id = t.id 
       LEFT JOIN users u ON i.customer_id = u.id 
       ORDER BY i.created_at DESC`
    );
    res.status(200).json({
      success: true,
      invoices: result.rows
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Generate a new invoice (bill checkout) for an active order
 */
export const createInvoice = async (req, res, next) => {
  try {
    const { order_id, discount_amount } = req.body;

    if (!order_id) {
      return next(new AppError('Please provide order ID.', 400));
    }

    // Check if order exists
    const orderResult = await db.query('SELECT * FROM orders WHERE id = $1', [order_id]);
    if (orderResult.rowCount === 0) {
      return next(new AppError('Order not found.', 404));
    }

    const order = orderResult.rows[0];

    // Check if invoice already exists for this order
    const dupCheck = await db.query('SELECT * FROM invoices WHERE order_id = $1', [order_id]);
    if (dupCheck.rowCount > 0) {
      return res.status(200).json({
        success: true,
        message: 'Invoice already generated for this order.',
        invoice: dupCheck.rows[0]
      });
    }

    // Subtotal is direct order total
    const subtotal = parseFloat(order.total_amount);
    
    // Tax computation (18% GST standard)
    const tax_amount = parseFloat((subtotal * 0.18).toFixed(2));
    const discount = parseFloat(discount_amount || 0);
    const total_amount = parseFloat((subtotal + tax_amount - discount).toFixed(2));

    let invoice;
    if (db.isDemoMode()) {
      const memoryDb = db.getMemoryDb();
      const id = memoryDb.invoices.length + 1;
      invoice = {
        id,
        order_id: parseInt(order_id),
        customer_id: order.customer_id,
        subtotal,
        tax_amount,
        discount_amount: discount,
        total_amount,
        payment_method: 'unpaid',
        status: 'pending',
        created_at: new Date()
      };
      memoryDb.invoices.push(invoice);
    } else {
      const insertResult = await db.query(
        `INSERT INTO invoices (order_id, customer_id, subtotal, tax_amount, discount_amount, total_amount, payment_method, status) 
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
        [order.id, order.customer_id, subtotal, tax_amount, discount, total_amount, 'unpaid', 'pending']
      );
      invoice = insertResult.rows[0];
    }

    res.status(201).json({
      success: true,
      message: 'Invoice generated successfully.',
      invoice
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Pay and settle bill invoice (Admin/Waiter only)
 */
export const payInvoice = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { payment_method } = req.body; // 'cash', 'card', 'upi'

    if (!payment_method || !['cash', 'card', 'upi'].includes(payment_method)) {
      return next(new AppError('Please provide a valid payment method.', 400));
    }

    // Check invoice exists
    const checkInv = await db.query('SELECT * FROM invoices WHERE id = $1', [id]);
    if (checkInv.rowCount === 0) {
      return next(new AppError('Invoice not found.', 404));
    }

    const invoice = checkInv.rows[0];
    if (invoice.status === 'paid') {
      return next(new AppError('Invoice has already been settled.', 400));
    }

    let updatedInvoice;
    if (db.isDemoMode()) {
      const memoryDb = db.getMemoryDb();
      const idx = memoryDb.invoices.findIndex(inv => inv.id === parseInt(id));
      if (idx !== -1) {
        memoryDb.invoices[idx].status = 'paid';
        memoryDb.invoices[idx].payment_method = payment_method;
        updatedInvoice = memoryDb.invoices[idx];

        // Cascade order & table state
        const orderId = updatedInvoice.order_id;
        const oIdx = memoryDb.orders.findIndex(o => o.id === orderId);
        if (oIdx !== -1) {
          memoryDb.orders[oIdx].status = 'completed';
          const tableId = memoryDb.orders[oIdx].table_id;
          if (tableId) {
            const tIdx = memoryDb.restaurant_tables.findIndex(t => t.id === tableId);
            if (tIdx !== -1) memoryDb.restaurant_tables[tIdx].status = 'available';
          }
        }
      }
    } else {
      // Settle invoice in PostgreSQL
      const invoiceResult = await db.query(
        "UPDATE invoices SET status = 'paid', payment_method = $1 WHERE id = $2 RETURNING *",
        [payment_method, id]
      );
      updatedInvoice = invoiceResult.rows[0];

      // Complete associated order
      const orderId = updatedInvoice.order_id;
      const orderResult = await db.query(
        "UPDATE orders SET status = 'completed', updated_at = NOW() WHERE id = $1 RETURNING *",
        [orderId]
      );
      
      // Free table to available
      const tableId = orderResult.rows[0].table_id;
      if (tableId) {
        await db.query("UPDATE restaurant_tables SET status = 'available' WHERE id = $1", [tableId]);
      }
    }

    // Broadcast update events to refresh tables layout and dashboard metrics instantly
    if (req.app.get('io')) {
      req.app.get('io').emit('billing:update', updatedInvoice);
      // Fetch and emit table layout updates
      const orderResult = await db.query('SELECT table_id FROM orders WHERE id = $1', [updatedInvoice.order_id]);
      if (orderResult.rows[0]?.table_id) {
        const tableResult = await db.query('SELECT * FROM restaurant_tables WHERE id = $1', [orderResult.rows[0].table_id]);
        req.app.get('io').emit('table:update', tableResult.rows[0]);
      }
    }

    res.status(200).json({
      success: true,
      message: 'Payment settled successfully.',
      invoice: updatedInvoice
    });
  } catch (err) {
    next(err);
  }
};
