import db from '../config/db.js';

/**
 * Get cumulative sales metrics and revenue charts (Admin only)
 */
export const getSalesReport = async (req, res, next) => {
  try {
    let salesData = [];
    let summary = {
      totalRevenue: 0,
      totalOrders: 0,
      averageOrderValue: 0,
      cashRevenue: 0,
      cardRevenue: 0,
      upiRevenue: 0
    };

    if (db.isDemoMode()) {
      const memoryDb = db.getMemoryDb();
      const settledInvoices = memoryDb.invoices.filter(i => i.status === 'paid');
      
      summary.totalOrders = settledInvoices.length;
      settledInvoices.forEach(inv => {
        const amt = parseFloat(inv.total_amount);
        summary.totalRevenue += amt;
        
        if (inv.payment_method === 'cash') summary.cashRevenue += amt;
        if (inv.payment_method === 'card') summary.cardRevenue += amt;
        if (inv.payment_method === 'upi') summary.upiRevenue += amt;
      });

      summary.averageOrderValue = summary.totalOrders > 0 ? parseFloat((summary.totalRevenue / summary.totalOrders).toFixed(2)) : 0;
      summary.totalRevenue = parseFloat(summary.totalRevenue.toFixed(2));
      summary.cashRevenue = parseFloat(summary.cashRevenue.toFixed(2));
      summary.cardRevenue = parseFloat(summary.cardRevenue.toFixed(2));
      summary.upiRevenue = parseFloat(summary.upiRevenue.toFixed(2));

      // Mock daily data for Recharts (last 7 days)
      const dayNames = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
      salesData = dayNames.map((day, idx) => {
        // Distribute revenue slightly dynamically for a beautiful graph
        const multiplier = (idx + 1) * 1.5;
        const revenue = parseFloat((summary.totalRevenue * (0.08 * multiplier)).toFixed(2)) || (120 * multiplier);
        const ordersCount = Math.round(revenue / 30) || idx + 2;
        return {
          name: day,
          revenue,
          orders: ordersCount
        };
      });
    } else {
      // Direct SQL Aggregations for PostgreSQL
      const totalRes = await db.query("SELECT COALESCE(SUM(total_amount), 0) as total, COUNT(*) as count FROM invoices WHERE status = 'paid'");
      const avgRes = await db.query("SELECT COALESCE(AVG(total_amount), 0) as avg FROM invoices WHERE status = 'paid'");
      
      const cashRes = await db.query("SELECT COALESCE(SUM(total_amount), 0) as total FROM invoices WHERE status = 'paid' AND payment_method = 'cash'");
      const cardRes = await db.query("SELECT COALESCE(SUM(total_amount), 0) as total FROM invoices WHERE status = 'paid' AND payment_method = 'card'");
      const upiRes = await db.query("SELECT COALESCE(SUM(total_amount), 0) as total FROM invoices WHERE status = 'paid' AND payment_method = 'upi'");

      summary = {
        totalRevenue: parseFloat(parseFloat(totalRes.rows[0].total).toFixed(2)),
        totalOrders: parseInt(totalRes.rows[0].count),
        averageOrderValue: parseFloat(parseFloat(avgRes.rows[0].avg).toFixed(2)),
        cashRevenue: parseFloat(parseFloat(cashRes.rows[0].total).toFixed(2)),
        cardRevenue: parseFloat(parseFloat(cardRes.rows[0].total).toFixed(2)),
        upiRevenue: parseFloat(parseFloat(upiRes.rows[0].total).toFixed(2))
      };

      // Query past 7 days of daily summaries
      const chartQuery = await db.query(
        `SELECT TO_CHAR(created_at, 'Dy') as name, SUM(total_amount) as revenue, COUNT(*) as orders 
         FROM invoices 
         WHERE status = 'paid' AND created_at >= NOW() - INTERVAL '7 days'
         GROUP BY TO_CHAR(created_at, 'Dy'), DATE_TRUNC('day', created_at)
         ORDER BY DATE_TRUNC('day', created_at) ASC`
      );
      salesData = chartQuery.rows;
    }

    res.status(200).json({
      success: true,
      summary,
      salesData
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Get restaurant occupancy metrics (Admin only)
 */
export const getOccupancyReport = async (req, res, next) => {
  try {
    let report = {
      occupancyRate: 0,
      occupiedTables: 0,
      availableTables: 0,
      reservedTables: 0,
      popularItems: []
    };

    const tablesResult = await db.query('SELECT status FROM restaurant_tables');
    const totalTables = tablesResult.rowCount;

    if (totalTables > 0) {
      tablesResult.rows.forEach(t => {
        if (t.status === 'occupied') report.occupiedTables++;
        if (t.status === 'available') report.availableTables++;
        if (t.status === 'reserved') report.reservedTables++;
      });
      report.occupancyRate = Math.round((report.occupiedTables / totalTables) * 100);
    }

    // Determine popular menu items
    if (db.isDemoMode()) {
      const memoryDb = db.getMemoryDb();
      // Compile menu frequencies
      const map = {};
      memoryDb.order_items.forEach(oi => {
        map[oi.menu_item_id] = (map[oi.menu_item_id] || 0) + oi.quantity;
      });

      const sorted = Object.entries(map).sort((a, b) => b[1] - a[1]).slice(0, 5);
      report.popularItems = sorted.map(([id, qty]) => {
        const item = memoryDb.menu_items.find(mi => mi.id === parseInt(id)) || {};
        return {
          name: item.name || 'Dish ID ' + id,
          quantity: qty,
          revenue: parseFloat((item.price * qty).toFixed(2))
        };
      });
    } else {
      const popularQuery = await db.query(
        `SELECT m.name, SUM(oi.quantity) as quantity, SUM(oi.quantity * oi.price) as revenue 
         FROM order_items oi 
         JOIN menu_items m ON oi.menu_item_id = m.id 
         GROUP BY m.name 
         ORDER BY quantity DESC 
         LIMIT 5`
      );
      report.popularItems = popularQuery.rows.map(row => ({
        name: row.name,
        quantity: parseInt(row.quantity),
        revenue: parseFloat(parseFloat(row.revenue).toFixed(2))
      }));
    }

    res.status(200).json({
      success: true,
      report
    });
  } catch (err) {
    next(err);
  }
};
