const express = require('express');
const router = express.Router();
const db = require('../config/db');
const auth = require('../middleware/auth');
const roleCheck = require('../middleware/roleCheck');

// GET /api/reports/dashboard
router.get('/dashboard', auth, roleCheck(['admin']), async (req, res) => {
  try {
    const [[totalParcels]] = await db.query('SELECT COUNT(*) as count FROM parcels');
    const [[totalDelivered]] = await db.query("SELECT COUNT(*) as count FROM parcels WHERE status = 'delivered'");
    const [[totalInTransit]] = await db.query("SELECT COUNT(*) as count FROM parcels WHERE status = 'in_transit'");
    const [[totalCouriers]] = await db.query('SELECT COUNT(*) as count FROM couriers');
    const [[revenue]] = await db.query("SELECT COALESCE(SUM(amount), 0) as total FROM payments WHERE payment_status = 'completed'");
    const [recentParcels] = await db.query(
      `SELECT p.*, u.username as sender_name FROM parcels p
       JOIN users u ON p.sender_id = u.id ORDER BY p.created_at DESC LIMIT 5`
    );

    res.json({
      total_parcels: totalParcels.count,
      total_delivered: totalDelivered.count,
      total_in_transit: totalInTransit.count,
      total_couriers: totalCouriers.count,
      total_revenue: revenue.total,
      recent_parcels: recentParcels
    });
  } catch (error) {
    console.error('Dashboard error:', error);
    res.status(500).json({ message: 'Server error.' });
  }
});

// GET /api/reports/deliveries
router.get('/deliveries', auth, roleCheck(['admin']), async (req, res) => {
  try {
    const { start_date, end_date } = req.query;
    let query = 'SELECT status, COUNT(*) as count FROM parcels';
    const params = [];
    const conditions = [];

    if (start_date) {
      conditions.push('created_at >= ?');
      params.push(start_date);
    }
    if (end_date) {
      conditions.push('created_at <= ?');
      params.push(end_date);
    }
    if (conditions.length > 0) {
      query += ' WHERE ' + conditions.join(' AND ');
    }
    query += ' GROUP BY status';

    const [stats] = await db.query(query, params);
    res.json(stats);
  } catch (error) {
    console.error('Delivery report error:', error);
    res.status(500).json({ message: 'Server error.' });
  }
});

// GET /api/reports/revenue
router.get('/revenue', auth, roleCheck(['admin']), async (req, res) => {
  try {
    const { start_date, end_date } = req.query;
    let condition = "WHERE payment_status = 'completed'";
    const params = [];

    if (start_date) {
      condition += ' AND paid_at >= ?';
      params.push(start_date);
    }
    if (end_date) {
      condition += ' AND paid_at <= ?';
      params.push(end_date);
    }

    const [byMethod] = await db.query(
      `SELECT payment_method, COUNT(*) as count, SUM(amount) as total FROM payments ${condition} GROUP BY payment_method`,
      params
    );

    const [byMonth] = await db.query(
      `SELECT DATE_FORMAT(paid_at, '%Y-%m') as month, COUNT(*) as count, SUM(amount) as total
       FROM payments ${condition} GROUP BY DATE_FORMAT(paid_at, '%Y-%m') ORDER BY month`,
      params
    );

    res.json({ by_method: byMethod, by_month: byMonth });
  } catch (error) {
    console.error('Revenue report error:', error);
    res.status(500).json({ message: 'Server error.' });
  }
});

module.exports = router;
