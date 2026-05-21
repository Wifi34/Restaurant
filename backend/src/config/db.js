import pg from 'pg';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';

dotenv.config();

const { Pool } = pg;

const connectionString = process.env.DATABASE_URL;
let pool = null;
let isDemoMode = false;
let seedReady = null; // Promise that resolves when seeding is complete

// High-fidelity in-memory mock database state for zero-install instant reviews
const memoryDb = {
  users: [],
  restaurant_tables: [],
  menu_items: [],
  reservations: [],
  orders: [],
  order_items: [],
  invoices: [],
  notifications: []
};

// Seed in-memory data for demo fallback (async to properly hash passwords)
const seedInMemoryData = async () => {
  console.log('[DineFlow DB] Seeding dynamic in-memory database fallback...');
  
  // Dynamically hash 'password123' at seed time so it always matches
  const salt = await bcrypt.genSalt(10);
  const mockPasswordHash = await bcrypt.hash('password123', salt);
  console.log('[DineFlow DB] Demo passwords hashed successfully.');
  
  memoryDb.users = [
    { id: 1, name: 'Alex Owner (Admin)', email: 'admin@dineflow.com', password: mockPasswordHash, role: 'admin', created_at: new Date() },
    { id: 2, name: 'Sarah Waiter', email: 'waiter@dineflow.com', password: mockPasswordHash, role: 'waiter', created_at: new Date() },
    { id: 3, name: 'Chef Gordon', email: 'kitchen@dineflow.com', password: mockPasswordHash, role: 'kitchen', created_at: new Date() },
    { id: 4, name: 'Jane Customer', email: 'customer@dineflow.com', password: mockPasswordHash, role: 'customer', created_at: new Date() }
  ];

  // Seed Restaurant Tables
  memoryDb.restaurant_tables = [
    { id: 1, table_number: 1, capacity: 2, status: 'available', coordinate_x: 15, coordinate_y: 15 },
    { id: 2, table_number: 2, capacity: 2, status: 'available', coordinate_x: 15, coordinate_y: 50 },
    { id: 3, table_number: 3, capacity: 4, status: 'available', coordinate_x: 50, coordinate_y: 15 },
    { id: 4, table_number: 4, capacity: 4, status: 'occupied', coordinate_x: 50, coordinate_y: 50 },
    { id: 5, table_number: 5, capacity: 6, status: 'reserved', coordinate_x: 80, coordinate_y: 15 },
    { id: 6, table_number: 6, capacity: 8, status: 'available', coordinate_x: 80, coordinate_y: 50 }
  ];

  // Seed Menu Items
  memoryDb.menu_items = [
    { id: 1, name: 'Truffle Arancini', description: 'Crispy risotto balls filled with wild mushrooms and black truffle, served with garlic aioli.', price: 14.50, category: 'appetizer', image_url: 'https://images.unsplash.com/photo-1541532713592-79a0317b6b77?w=500', is_available: true },
    { id: 2, name: 'Burrata & Heirloom Tomato', description: 'Creamy burrata pugliese, organic heirloom tomatoes, basil pesto, and aged balsamic glaze.', price: 16.00, category: 'appetizer', image_url: 'https://images.unsplash.com/photo-1592417817098-8f3d6eb19675?w=500', is_available: true },
    { id: 3, name: 'Wagyu Beef Burger', description: '8oz American Wagyu beef, sharp white cheddar, caramelized onions, and house burger sauce on brioche bun.', price: 24.50, category: 'main', image_url: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=500', is_available: true },
    { id: 4, name: 'Pan-Seared Chilean Sea Bass', description: 'Served over wild mushroom risotto, baby asparagus, and a delicate saffron butter emulsion.', price: 38.00, category: 'main', image_url: 'https://images.unsplash.com/photo-1519708227418-c8fd9a32b7a2?w=500', is_available: true },
    { id: 5, name: 'Linguine Alle Vongole', description: 'Fresh linguine tossed with baby clams, white wine, garlic, red pepper flakes, and extra virgin olive oil.', price: 26.00, category: 'main', image_url: 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=500', is_available: true },
    { id: 6, name: 'Signature Lava Cake', description: 'Warm dark chocolate cake with a molten center, served with Madagascan vanilla bean gelato.', price: 12.00, category: 'dessert', image_url: 'https://images.unsplash.com/photo-1606313564200-e75d5e30476c?w=500', is_available: true },
    { id: 7, name: 'Espresso Martini Creme Brulee', description: 'Classic rich custard infused with Kahlua and espresso, topped with a caramelized sugar shell.', price: 11.50, category: 'dessert', image_url: 'https://images.unsplash.com/photo-1516685018646-549198525c1b?w=500', is_available: true },
    { id: 8, name: 'Old Fashioned Smoked Bourbon', description: 'Premium rye bourbon, Angostura bitters, demerara sugar, cold-smoked with hickory wood.', price: 15.00, category: 'beverage', image_url: 'https://images.unsplash.com/photo-1514362545857-3bc16c4c7d1b?w=500', is_available: true },
    { id: 9, name: 'Fresh Hibiscus Lemonade', description: 'Organic steeped hibiscus blossoms, freshly squeezed lemon juice, and pure agave nectar.', price: 6.50, category: 'beverage', image_url: 'https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?w=500', is_available: true }
  ];

  // Seed some Orders
  memoryDb.orders = [
    { id: 1, customer_id: 4, table_id: 4, waiter_id: 2, total_amount: 55.00, status: 'cooking', created_at: new Date(Date.now() - 30 * 60000), updated_at: new Date() },
    { id: 2, customer_id: null, table_id: 5, waiter_id: 2, total_amount: 30.50, status: 'pending', created_at: new Date(Date.now() - 10 * 60000), updated_at: new Date() }
  ];

  // Seed Order Items
  memoryDb.order_items = [
    { id: 1, order_id: 1, menu_item_id: 3, quantity: 1, price: 24.50, special_instructions: 'Medium rare, no onions', status: 'cooking' },
    { id: 2, order_id: 1, menu_item_id: 1, quantity: 2, price: 14.50, special_instructions: 'Extra aioli', status: 'ready' },
    { id: 3, order_id: 2, menu_item_id: 8, quantity: 2, price: 15.00, special_instructions: 'Well smoked', status: 'pending' }
  ];

  // Seed Reservations
  memoryDb.reservations = [
    { id: 1, customer_id: 4, table_id: 5, reservation_date: new Date().toISOString().split('T')[0], reservation_time: '19:30:00', party_size: 4, status: 'approved', notes: 'Anniversary dinner. Prefer window seat.', created_at: new Date() }
  ];
  
  // Seed Notifications
  memoryDb.notifications = [
    { id: 1, user_id: 1, message: 'New table reservation placed for Table 5', is_read: false, type: 'reservation', created_at: new Date() }
  ];

  console.log('[DineFlow DB] In-memory seed complete. Demo accounts ready.');
};

if (connectionString) {
  try {
    pool = new Pool({
      connectionString,
      connectionTimeoutMillis: 5000,
      idleTimeoutMillis: 10000,
      max: 10,
      ssl: {
        rejectUnauthorized: false
      }
    });
    
    // Check connection
    pool.connect((err, client, release) => {
      if (err) {
        console.error('\n============================================================');
        console.error('[DineFlow DB] ERROR: Failed to connect to PostgreSQL database!');
        console.error('Reason:', err.message);
        console.error('[DineFlow DB] WARNING: Server will continue running in DYNAMIC DEMO MODE.');
        console.error('All data modifications will stay in memory for review convenience.');
        console.error('============================================================\n');
        isDemoMode = true;
        seedReady = seedInMemoryData();
      } else {
        console.log('[DineFlow DB] SUCCESS: Connected to PostgreSQL server.');
        release();
      }
    });
  } catch (err) {
    console.error('[DineFlow DB] Initialization error:', err.message);
    isDemoMode = true;
    seedReady = seedInMemoryData();
  }
} else {
  console.warn('[DineFlow DB] WARNING: DATABASE_URL environment variable is missing. Entering DEMO MODE.');
  isDemoMode = true;
  seedReady = seedInMemoryData();
}

/**
 * Executes a PostgreSQL database query. Runs in-memory state engine in Demo Mode.
 * @param {string} text - SQL Query statement
 * @param {Array} params - Query parameters values
 * @returns {Promise<object>} - PostgreSQL query result object { rows, rowCount }
 */
const query = async (text, params = []) => {
  if (!isDemoMode && pool) {
    try {
      return await pool.query(text, params);
    } catch (error) {
      console.error('[DineFlow DB] SQL execution error. Fallback query logging:', text, params, error);
      throw error;
    }
  }

  // Wait for async seeding to complete before processing any demo queries
  if (seedReady) {
    await seedReady;
    seedReady = null; // Only wait once
  }

  // Pure JavaScript SQL Simulator for Dynamic Demo Mode
  // This translates basic SELECT/INSERT/UPDATE queries into local memory operations.
  const normalizedText = text.replace(/\s+/g, ' ').trim().toLowerCase();
  
  try {
    // 1. SELECT USERS BY EMAIL
    if (normalizedText.includes('select') && normalizedText.includes('users') && normalizedText.includes('email =')) {
      const email = params[0];
      const match = memoryDb.users.find(u => u.email === email);
      return { rows: match ? [match] : [], rowCount: match ? 1 : 0 };
    }
    
    // SELECT USER BY ID
    if (normalizedText.includes('select') && normalizedText.includes('users') && normalizedText.includes('id =')) {
      const id = parseInt(params[0]);
      const match = memoryDb.users.find(u => u.id === id);
      return { rows: match ? [match] : [], rowCount: match ? 1 : 0 };
    }

    // INSERT INTO USERS
    if (normalizedText.includes('insert into users')) {
      const [name, email, password, role] = params;
      const id = memoryDb.users.length + 1;
      const newUser = { id, name, email, password, role, created_at: new Date() };
      memoryDb.users.push(newUser);
      return { rows: [newUser], rowCount: 1 };
    }

    // 2. SELECT RESTAURANT TABLES
    if (normalizedText.includes('select') && normalizedText.includes('restaurant_tables')) {
      if (normalizedText.includes('where id =')) {
        const id = parseInt(params[0]);
        const match = memoryDb.restaurant_tables.find(t => t.id === id);
        return { rows: match ? [match] : [], rowCount: match ? 1 : 0 };
      }
      if (normalizedText.includes('where table_number =')) {
        const num = parseInt(params[0]);
        const match = memoryDb.restaurant_tables.find(t => t.table_number === num);
        return { rows: match ? [match] : [], rowCount: match ? 1 : 0 };
      }
      return { rows: [...memoryDb.restaurant_tables].sort((a, b) => a.table_number - b.table_number), rowCount: memoryDb.restaurant_tables.length };
    }

    // UPDATE RESTAURANT TABLES
    if (normalizedText.includes('update restaurant_tables')) {
      // Expect: UPDATE restaurant_tables SET status = $1 WHERE id = $2
      // OR coordinates update: UPDATE restaurant_tables SET coordinate_x = $1, coordinate_y = $2 WHERE id = $3
      if (normalizedText.includes('status =') && normalizedText.includes('where id =')) {
        const [status, id] = params;
        const index = memoryDb.restaurant_tables.findIndex(t => t.id === parseInt(id));
        if (index !== -1) {
          memoryDb.restaurant_tables[index].status = status;
          return { rows: [memoryDb.restaurant_tables[index]], rowCount: 1 };
        }
      }
      if (normalizedText.includes('coordinate_x =') && normalizedText.includes('where id =')) {
        const [x, y, id] = params;
        const index = memoryDb.restaurant_tables.findIndex(t => t.id === parseInt(id));
        if (index !== -1) {
          memoryDb.restaurant_tables[index].coordinate_x = parseInt(x);
          memoryDb.restaurant_tables[index].coordinate_y = parseInt(y);
          return { rows: [memoryDb.restaurant_tables[index]], rowCount: 1 };
        }
      }
    }

    // INSERT INTO RESTAURANT TABLES
    if (normalizedText.includes('insert into restaurant_tables')) {
      const [table_number, capacity, status, coordinate_x, coordinate_y] = params;
      const id = memoryDb.restaurant_tables.length + 1;
      const newTable = { id, table_number: parseInt(table_number), capacity: parseInt(capacity), status: status || 'available', coordinate_x: coordinate_x || 0, coordinate_y: coordinate_y || 0 };
      memoryDb.restaurant_tables.push(newTable);
      return { rows: [newTable], rowCount: 1 };
    }

    // 3. MENU ITEMS
    if (normalizedText.includes('select') && normalizedText.includes('menu_items')) {
      if (normalizedText.includes('where id =')) {
        const id = parseInt(params[0]);
        const match = memoryDb.menu_items.find(m => m.id === id);
        return { rows: match ? [match] : [], rowCount: match ? 1 : 0 };
      }
      return { rows: memoryDb.menu_items.filter(m => m.is_available), rowCount: memoryDb.menu_items.length };
    }

    if (normalizedText.includes('insert into menu_items')) {
      const [name, description, price, category, image_url] = params;
      const id = memoryDb.menu_items.length + 1;
      const newItem = { id, name, description, price: parseFloat(price), category, image_url, is_available: true, created_at: new Date() };
      memoryDb.menu_items.push(newItem);
      return { rows: [newItem], rowCount: 1 };
    }

    if (normalizedText.includes('update menu_items')) {
      const [name, description, price, category, image_url, id] = params;
      const index = memoryDb.menu_items.findIndex(m => m.id === parseInt(id));
      if (index !== -1) {
        memoryDb.menu_items[index] = { 
          ...memoryDb.menu_items[index], 
          name, description, price: parseFloat(price), category, image_url 
        };
        return { rows: [memoryDb.menu_items[index]], rowCount: 1 };
      }
    }

    if (normalizedText.includes('delete from menu_items') || (normalizedText.includes('update menu_items') && normalizedText.includes('is_available = false'))) {
      const id = parseInt(params[0]);
      const index = memoryDb.menu_items.findIndex(m => m.id === id);
      if (index !== -1) {
        memoryDb.menu_items[index].is_available = false; // soft delete
        return { rows: [memoryDb.menu_items[index]], rowCount: 1 };
      }
    }

    // 4. RESERVATIONS
    if (normalizedText.includes('select') && normalizedText.includes('reservations')) {
      if (normalizedText.includes('customer_id =')) {
        const customerId = parseInt(params[0]);
        const matches = memoryDb.reservations.filter(r => r.customer_id === customerId);
        // enrich with table number
        const enriched = matches.map(r => ({
          ...r,
          table_number: memoryDb.restaurant_tables.find(t => t.id === r.table_id)?.table_number || null,
          customer_name: memoryDb.users.find(u => u.id === r.customer_id)?.name || 'Guest'
        }));
        return { rows: enriched, rowCount: enriched.length };
      }
      
      // Select all for admin
      const enriched = memoryDb.reservations.map(r => ({
        ...r,
        table_number: memoryDb.restaurant_tables.find(t => t.id === r.table_id)?.table_number || null,
        customer_name: memoryDb.users.find(u => u.id === r.customer_id)?.name || 'Guest',
        customer_email: memoryDb.users.find(u => u.id === r.customer_id)?.email || ''
      }));
      return { rows: enriched, rowCount: enriched.length };
    }

    if (normalizedText.includes('insert into reservations')) {
      const [customer_id, table_id, reservation_date, reservation_time, party_size, notes] = params;
      const id = memoryDb.reservations.length + 1;
      const newRes = { 
        id, 
        customer_id: parseInt(customer_id), 
        table_id: table_id ? parseInt(table_id) : null, 
        reservation_date, 
        reservation_time, 
        party_size: parseInt(party_size), 
        status: 'pending', 
        notes, 
        created_at: new Date() 
      };
      memoryDb.reservations.push(newRes);
      
      // Auto-notify admins
      memoryDb.notifications.push({
        id: memoryDb.notifications.length + 1,
        user_id: 1, // admin
        message: `New reservation requested by ${memoryDb.users.find(u => u.id === parseInt(customer_id))?.name || 'Customer'}`,
        is_read: false,
        type: 'reservation',
        created_at: new Date()
      });

      return { rows: [newRes], rowCount: 1 };
    }

    if (normalizedText.includes('update reservations')) {
      // UPDATE reservations SET status = $1, table_id = $2 WHERE id = $3
      const [status, table_id, id] = params;
      const index = memoryDb.reservations.findIndex(r => r.id === parseInt(id));
      if (index !== -1) {
        memoryDb.reservations[index].status = status;
        memoryDb.reservations[index].table_id = table_id ? parseInt(table_id) : null;
        
        // If approved, update table status to 'reserved'
        if (status === 'approved' && table_id) {
          const tIdx = memoryDb.restaurant_tables.findIndex(t => t.id === parseInt(table_id));
          if (tIdx !== -1) memoryDb.restaurant_tables[tIdx].status = 'reserved';
        }
        
        return { rows: [memoryDb.reservations[index]], rowCount: 1 };
      }
    }

    // 5. ORDERS
    if (normalizedText.includes('select') && normalizedText.includes('orders')) {
      if (normalizedText.includes('where id =') || normalizedText.includes('o.id =')) {
        const id = parseInt(params[0]);
        const order = memoryDb.orders.find(o => o.id === id);
        if (!order) return { rows: [], rowCount: 0 };
        // Enrich order with items
        const enrichedItems = memoryDb.order_items
          .filter(oi => oi.order_id === id)
          .map(oi => {
            const m = memoryDb.menu_items.find(mi => mi.id === oi.menu_item_id) || {};
            return {
              ...oi,
              name: m.name,
              category: m.category,
              price: oi.price
            };
          });
        const enrichedOrder = {
          ...order,
          table_number: memoryDb.restaurant_tables.find(t => t.id === order.table_id)?.table_number || null,
          waiter_name: memoryDb.users.find(u => u.id === order.waiter_id)?.name || null,
          items: enrichedItems
        };
        return { rows: [enrichedOrder], rowCount: 1 };
      }

      // Select all active orders
      const enrichedOrders = memoryDb.orders.map(order => {
        const enrichedItems = memoryDb.order_items
          .filter(oi => oi.order_id === order.id)
          .map(oi => {
            const m = memoryDb.menu_items.find(mi => mi.id === oi.menu_item_id) || {};
            return { ...oi, name: m.name, category: m.category };
          });
        return {
          ...order,
          table_number: memoryDb.restaurant_tables.find(t => t.id === order.table_id)?.table_number || null,
          waiter_name: memoryDb.users.find(u => u.id === order.waiter_id)?.name || null,
          items: enrichedItems
        };
      });
      return { rows: enrichedOrders, rowCount: enrichedOrders.length };
    }

    if (normalizedText.includes('insert into orders')) {
      const [customer_id, table_id, waiter_id, total_amount] = params;
      const id = memoryDb.orders.length + 1;
      const newOrder = {
        id,
        customer_id: customer_id ? parseInt(customer_id) : null,
        table_id: table_id ? parseInt(table_id) : null,
        waiter_id: waiter_id ? parseInt(waiter_id) : null,
        total_amount: parseFloat(total_amount || 0),
        status: 'pending',
        created_at: new Date(),
        updated_at: new Date()
      };
      memoryDb.orders.push(newOrder);

      // Set table to occupied
      if (table_id) {
        const tIdx = memoryDb.restaurant_tables.findIndex(t => t.id === parseInt(table_id));
        if (tIdx !== -1) memoryDb.restaurant_tables[tIdx].status = 'occupied';
      }

      return { rows: [newOrder], rowCount: 1 };
    }

    if (normalizedText.includes('update orders')) {
      // UPDATE orders SET status = $1, total_amount = $2 WHERE id = $3
      if (normalizedText.includes('status =') && normalizedText.includes('total_amount =')) {
        const [status, total, id] = params;
        const index = memoryDb.orders.findIndex(o => o.id === parseInt(id));
        if (index !== -1) {
          memoryDb.orders[index].status = status;
          memoryDb.orders[index].total_amount = parseFloat(total);
          memoryDb.orders[index].updated_at = new Date();
          return { rows: [memoryDb.orders[index]], rowCount: 1 };
        }
      }
      if (normalizedText.includes('status =') && !normalizedText.includes('total_amount =')) {
        const [status, id] = params;
        const index = memoryDb.orders.findIndex(o => o.id === parseInt(id));
        if (index !== -1) {
          memoryDb.orders[index].status = status;
          memoryDb.orders[index].updated_at = new Date();
          return { rows: [memoryDb.orders[index]], rowCount: 1 };
        }
      }
    }

    // 6. ORDER ITEMS
    if (normalizedText.includes('insert into order_items')) {
      const [order_id, menu_item_id, quantity, price, special_instructions] = params;
      const id = memoryDb.order_items.length + 1;
      const newOrderItem = {
        id,
        order_id: parseInt(order_id),
        menu_item_id: parseInt(menu_item_id),
        quantity: parseInt(quantity),
        price: parseFloat(price),
        special_instructions,
        status: 'pending'
      };
      memoryDb.order_items.push(newOrderItem);
      return { rows: [newOrderItem], rowCount: 1 };
    }

    if (normalizedText.includes('update order_items')) {
      // UPDATE order_items SET status = $1 WHERE id = $2
      const [status, id] = params;
      const index = memoryDb.order_items.findIndex(oi => oi.id === parseInt(id));
      if (index !== -1) {
        memoryDb.order_items[index].status = status;
        
        // Cascade check: if all order items in this order are 'ready' or 'served', update overall order
        const orderId = memoryDb.order_items[index].order_id;
        const siblingItems = memoryDb.order_items.filter(oi => oi.order_id === orderId);
        const allReady = siblingItems.every(oi => oi.status === 'ready' || oi.status === 'served');
        const allServed = siblingItems.every(oi => oi.status === 'served');

        const orderIdx = memoryDb.orders.findIndex(o => o.id === orderId);
        if (orderIdx !== -1) {
          if (allServed) {
            memoryDb.orders[orderIdx].status = 'served';
          } else if (allReady) {
            memoryDb.orders[orderIdx].status = 'ready';
          }
        }

        return { rows: [memoryDb.order_items[index]], rowCount: 1 };
      }
    }

    // 7. INVOICES
    if (normalizedText.includes('insert into invoices')) {
      const [order_id, customer_id, subtotal, tax_amount, discount_amount, total_amount, payment_method, status] = params;
      const id = memoryDb.invoices.length + 1;
      const newInvoice = {
        id,
        order_id: parseInt(order_id),
        customer_id: customer_id ? parseInt(customer_id) : null,
        subtotal: parseFloat(subtotal),
        tax_amount: parseFloat(tax_amount),
        discount_amount: parseFloat(discount_amount),
        total_amount: parseFloat(total_amount),
        payment_method,
        status: status || 'pending',
        created_at: new Date()
      };
      memoryDb.invoices.push(newInvoice);
      return { rows: [newInvoice], rowCount: 1 };
    }

    if (normalizedText.includes('update invoices')) {
      // UPDATE invoices SET status = 'paid', payment_method = $1 WHERE id = $2
      const [payment_method, id] = params;
      const index = memoryDb.invoices.findIndex(inv => inv.id === parseInt(id));
      if (index !== -1) {
        memoryDb.invoices[index].status = 'paid';
        if (payment_method) memoryDb.invoices[index].payment_method = payment_method;
        
        // Also update table to available and order to completed
        const orderId = memoryDb.invoices[index].order_id;
        const oIdx = memoryDb.orders.findIndex(o => o.id === orderId);
        if (oIdx !== -1) {
          memoryDb.orders[oIdx].status = 'completed';
          const tableId = memoryDb.orders[oIdx].table_id;
          if (tableId) {
            const tIdx = memoryDb.restaurant_tables.findIndex(t => t.id === tableId);
            if (tIdx !== -1) memoryDb.restaurant_tables[tIdx].status = 'available';
          }
        }
        return { rows: [memoryDb.invoices[index]], rowCount: 1 };
      }
    }

    if (normalizedText.includes('select') && normalizedText.includes('invoices')) {
      if (normalizedText.includes('where id =')) {
        const id = parseInt(params[0]);
        const match = memoryDb.invoices.find(inv => inv.id === id);
        return { rows: match ? [match] : [], rowCount: match ? 1 : 0 };
      }
      
      const enriched = memoryDb.invoices.map(inv => {
        const order = memoryDb.orders.find(o => o.id === inv.order_id) || {};
        return {
          ...inv,
          table_number: memoryDb.restaurant_tables.find(t => t.id === order.table_id)?.table_number || null,
          customer_name: memoryDb.users.find(u => u.id === inv.customer_id)?.name || 'Guest'
        };
      });
      return { rows: enriched, rowCount: enriched.length };
    }

    // 8. NOTIFICATIONS
    if (normalizedText.includes('select') && normalizedText.includes('notifications')) {
      const user_id = parseInt(params[0]);
      // filter notifications for admin (user_id = 1) or user
      const matches = memoryDb.notifications.filter(n => n.user_id === user_id || n.user_id === null);
      return { rows: matches.sort((a, b) => b.created_at - a.created_at), rowCount: matches.length };
    }

    if (normalizedText.includes('update notifications')) {
      const user_id = parseInt(params[0]);
      memoryDb.notifications.forEach(n => {
        if (n.user_id === user_id) n.is_read = true;
      });
      return { rows: [], rowCount: 1 };
    }

    console.warn('[DineFlow DB] Mock SQL fallthrough. Query statement unhandled. Returning empty mock response:', text);
    return { rows: [], rowCount: 0 };
  } catch (err) {
    console.error('[DineFlow DB] Error executing mock query simulation:', err);
    throw err;
  }
};

export default {
  query,
  pool,
  isDemoMode: () => isDemoMode,
  getMemoryDb: () => memoryDb
};
