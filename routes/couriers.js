const express = require('express');
const router = express.Router();
const db = require('../config/db');
const auth = require('../middleware/auth');
const roleCheck = require('../middleware/roleCheck');

// GET /api/couriers
router.get('/', auth, roleCheck(['admin']), async (req, res) => {
  try {
    const [couriers] = await db.query(
      `SELECT c.*, u.username, u.email, u.phone
       FROM couriers c JOIN users u ON c.user_id = u.id
       ORDER BY c.created_at DESC`
    );
    res.json(couriers);
  } catch (error) {
    console.error('List couriers error:', error);
    res.status(500).json({ message: 'Server error.' });
  }
});

// POST /api/couriers
router.post('/', auth, roleCheck(['admin']), async (req, res) => {
  try {
    const { user_id, vehicle_type, license_plate, current_location } = req.body;

    if (!user_id) {
      return res.status(400).json({ message: 'User ID is required.' });
    }

    const [users] = await db.query('SELECT id FROM users WHERE id = ?', [user_id]);
    if (users.length === 0) {
      return res.status(404).json({ message: 'User not found.' });
    }

    await db.query('UPDATE users SET role = ? WHERE id = ?', ['courier', user_id]);

    const [result] = await db.query(
      'INSERT INTO couriers (user_id, vehicle_type, license_plate, current_location) VALUES (?, ?, ?, ?)',
      [user_id, vehicle_type || null, license_plate || null, current_location || null]
    );

    res.status(201).json({ message: 'Courier created successfully', courier_id: result.insertId });
  } catch (error) {
    console.error('Create courier error:', error);
    res.status(500).json({ message: 'Server error.' });
  }
});

// PUT /api/couriers/:id/availability
router.put('/:id/availability', auth, roleCheck(['admin', 'courier']), async (req, res) => {
  try {
    const { is_available } = req.body;
    await db.query('UPDATE couriers SET is_available = ? WHERE id = ?', [is_available, req.params.id]);
    res.json({ message: 'Courier availability updated.' });
  } catch (error) {
    console.error('Update availability error:', error);
    res.status(500).json({ message: 'Server error.' });
  }
});

// GET /api/couriers/:id/assignments
router.get('/:id/assignments', auth, roleCheck(['admin', 'courier']), async (req, res) => {
  try {
    const [assignments] = await db.query(
      `SELECT a.*, p.tracking_number, p.receiver_name, p.receiver_city, p.status as parcel_status
       FROM assignments a JOIN parcels p ON a.parcel_id = p.id
       WHERE a.courier_id = ? ORDER BY a.assigned_at DESC`,
      [req.params.id]
    );
    res.json(assignments);
  } catch (error) {
    console.error('Get courier assignments error:', error);
    res.status(500).json({ message: 'Server error.' });
  }
});

module.exports = router;
