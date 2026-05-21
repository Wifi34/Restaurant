import db from '../config/db.js';
import { AppError } from '../middleware/errorMiddleware.js';

/**
 * Get all active/historical orders
 */
export const getOrders = async (req, res, next) => {
  try {
    let result;
    if (req.user.role === 'customer') {
      result = await db.query(
        `SELECT o.*, t.table_number 
         FROM orders o 
         LEFT JOIN restaurant_tables t ON o.table_id = t.id 
         WHERE o.customer_id = $1 
         ORDER BY o.created_at DESC`,
        [req.user.id]
      );
    } else {
      // Admins, Waiters, Kitchen see active orders
      result = await db.query(
        `SELECT o.*, t.table_number, w.name as waiter_name, c.name as customer_name 
         FROM orders o 
         LEFT JOIN restaurant_tables t ON o.table_id = t.id 
         LEFT JOIN users w ON o.waiter_id = w.id 
         LEFT JOIN users c ON o.customer_id = c.id 
         ORDER BY o.created_at DESC`
      );
    }

    res.status(200).json({
      success: true,
      orders: result.rows
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Get specific order detail with items
 */
export const getOrderById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const result = await db.query('SELECT * FROM orders WHERE id = $1', [id]);
    if (result.rowCount === 0) {
      return next(new AppError('Order not found.', 404));
    }

    res.status(200).json({
      success: true,
      order: result.rows[0]
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Place a new order ticket (Waiter or Customer table-ordering)
 */
export const createOrder = async (req, res, next) => {
  try {
    const { table_id, customer_id, items } = req.body; // items = [{ menu_item_id, quantity, special_instructions }]

    if (!items || !Array.isArray(items) || items.length === 0) {
      return next(new AppError('Please add at least one menu item to the order.', 400));
    }

    const waiterId = req.user.role === 'waiter' ? req.user.id : null;
    const finalCustomerId = req.user.role === 'customer' ? req.user.id : (customer_id || null);

    // Calculate total price by matching against DB prices (prevents client price manipulation!)
    let total_amount = 0;
    const itemsWithPricing = [];

    for (const item of items) {
      const menuResult = await db.query('SELECT * FROM menu_items WHERE id = $1 AND is_available = true', [item.menu_item_id]);
      if (menuResult.rowCount === 0) {
        return next(new AppError(`Menu item ID ${item.menu_item_id} is not available.`, 404));
      }
      
      const menu = menuResult.rows[0];
      const itemPrice = parseFloat(menu.price);
      total_amount += itemPrice * parseInt(item.quantity);

      itemsWithPricing.push({
        menu_item_id: item.menu_item_id,
        quantity: parseInt(item.quantity),
        price: itemPrice,
        special_instructions: item.special_instructions || ''
      });
    }

    let order;

    if (db.isDemoMode()) {
      const memoryDb = db.getMemoryDb();
      
      // Save Order
      const orderId = memoryDb.orders.length + 1;
      order = {
        id: orderId,
        customer_id: finalCustomerId,
        table_id: table_id ? parseInt(table_id) : null,
        waiter_id: waiterId,
        total_amount,
        status: 'pending',
        created_at: new Date(),
        updated_at: new Date()
      };
      memoryDb.orders.push(order);

      // Save Order Items
      for (const item of itemsWithPricing) {
        const itemId = memoryDb.order_items.length + 1;
        memoryDb.order_items.push({
          id: itemId,
          order_id: orderId,
          menu_item_id: item.menu_item_id,
          quantity: item.quantity,
          price: item.price,
          special_instructions: item.special_instructions,
          status: 'pending'
        });
      }

      // Mark Table Occupied
      if (table_id) {
        const tIdx = memoryDb.restaurant_tables.findIndex(t => t.id === parseInt(table_id));
        if (tIdx !== -1) memoryDb.restaurant_tables[tIdx].status = 'occupied';
      }
    } else {
      // PostgreSQL transactional implementation
      // Create main order record
      const orderResult = await db.query(
        'INSERT INTO orders (customer_id, table_id, waiter_id, total_amount, status) VALUES ($1, $2, $3, $4, $5) RETURNING *',
        [finalCustomerId, table_id ? parseInt(table_id) : null, waiterId, total_amount, 'pending']
      );
      order = orderResult.rows[0];

      // Bulk insert order items
      for (const item of itemsWithPricing) {
        await db.query(
          'INSERT INTO order_items (order_id, menu_item_id, quantity, price, special_instructions, status) VALUES ($1, $2, $3, $4, $5, $6)',
          [order.id, item.menu_item_id, item.quantity, item.price, item.special_instructions, 'pending']
        );
      }

      // Mark assigned table occupied
      if (table_id) {
        await db.query("UPDATE restaurant_tables SET status = 'occupied' WHERE id = $1", [table_id]);
      }
    }

    // Populate table details for the event broadcast
    const enrichedResult = await db.query('SELECT o.*, t.table_number FROM orders o LEFT JOIN restaurant_tables t ON o.table_id = t.id WHERE o.id = $1', [order.id]);
    const finalOrder = enrichedResult.rows[0] || order;

    // Real-time broadcasts
    if (req.app.get('io')) {
      req.app.get('io').emit('order:new', finalOrder);
      // Also broadcast table updates since table status changed to 'occupied'
      if (table_id) {
        const updatedTable = await db.query('SELECT * FROM restaurant_tables WHERE id = $1', [table_id]);
        req.app.get('io').emit('table:update', updatedTable.rows[0]);
      }
    }

    res.status(201).json({
      success: true,
      message: 'Order created successfully and sent to the kitchen.',
      order: finalOrder
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Update general order status (Kitchen/Waiter/Admin)
 */
export const updateOrderStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!status || !['pending', 'cooking', 'ready', 'served', 'completed', 'cancelled'].includes(status)) {
      return next(new AppError('Please provide a valid overall order status.', 400));
    }

    const checkOrder = await db.query('SELECT * FROM orders WHERE id = $1', [id]);
    if (checkOrder.rowCount === 0) {
      return next(new AppError('Order not found.', 404));
    }

    let result;
    if (db.isDemoMode()) {
      const memoryDb = db.getMemoryDb();
      const idx = memoryDb.orders.findIndex(o => o.id === parseInt(id));
      if (idx !== -1) {
        memoryDb.orders[idx].status = status;
        memoryDb.orders[idx].updated_at = new Date();
        result = { rows: [memoryDb.orders[idx]] };
      }
    } else {
      result = await db.query(
        'UPDATE orders SET status = $1, updated_at = NOW() WHERE id = $2 RETURNING *',
        [status, id]
      );
    }

    const updatedOrder = result.rows[0];

    // Real-time socket broadcast to KDS, Admin dashboard and Customer trackers
    if (req.app.get('io')) {
      req.app.get('io').emit('order:update', updatedOrder);
    }

    res.status(200).json({
      success: true,
      message: `Order status updated to ${status}.`,
      order: updatedOrder
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Update status of individual order item in KDS (e.g. one specific burger cooking -> ready)
 */
export const updateOrderItemStatus = async (req, res, next) => {
  try {
    const { orderItemId } = req.params;
    const { status } = req.body; // 'pending', 'cooking', 'ready', 'served'

    if (!status || !['pending', 'cooking', 'ready', 'served'].includes(status)) {
      return next(new AppError('Please provide a valid order item status.', 400));
    }

    const checkItem = await db.query('SELECT * FROM order_items WHERE id = $1', [orderItemId]);
    if (checkItem.rowCount === 0) {
      return next(new AppError('Order item not found.', 404));
    }

    let result;
    if (db.isDemoMode()) {
      const memoryDb = db.getMemoryDb();
      const idx = memoryDb.order_items.findIndex(oi => oi.id === parseInt(orderItemId));
      if (idx !== -1) {
        memoryDb.order_items[idx].status = status;

        // Cascade checks
        const orderId = memoryDb.order_items[idx].order_id;
        const siblings = memoryDb.order_items.filter(oi => oi.order_id === orderId);
        const allReady = siblings.every(oi => oi.status === 'ready' || oi.status === 'served');
        const allServed = siblings.every(oi => oi.status === 'served');

        const oIdx = memoryDb.orders.findIndex(o => o.id === orderId);
        if (oIdx !== -1) {
          if (allServed) memoryDb.orders[oIdx].status = 'served';
          else if (allReady) memoryDb.orders[oIdx].status = 'ready';
          else memoryDb.orders[oIdx].status = 'cooking';
        }

        result = { rows: [memoryDb.order_items[idx]] };
      }
    } else {
      // 1. Update order item status
      result = await db.query(
        'UPDATE order_items SET status = $1 WHERE id = $2 RETURNING *',
        [status, orderItemId]
      );

      // 2. Query siblings to determine if overall order status has shifted
      const orderId = result.rows[0].order_id;
      const siblingResult = await db.query('SELECT status FROM order_items WHERE order_id = $1', [orderId]);
      const siblings = siblingResult.rows;

      const allReady = siblings.every(oi => oi.status === 'ready' || oi.status === 'served');
      const allServed = siblings.every(oi => oi.status === 'served');

      if (allServed) {
        await db.query("UPDATE orders SET status = 'served', updated_at = NOW() WHERE id = $1", [orderId]);
      } else if (allReady) {
        await db.query("UPDATE orders SET status = 'ready', updated_at = NOW() WHERE id = $1", [orderId]);
      } else {
        await db.query("UPDATE orders SET status = 'cooking', updated_at = NOW() WHERE id = $1", [orderId]);
      }
    }

    // Query enriched order to broadcast current details
    const orderId = result.rows[0].order_id;
    const enrichedOrderResult = await db.query('SELECT * FROM orders WHERE id = $1', [orderId]);
    
    if (req.app.get('io') && enrichedOrderResult.rows[0]) {
      req.app.get('io').emit('kitchen:update', enrichedOrderResult.rows[0]);
    }

    res.status(200).json({
      success: true,
      message: `Item status updated to ${status}.`,
      item: result.rows[0]
    });
  } catch (err) {
    next(err);
  }
};
