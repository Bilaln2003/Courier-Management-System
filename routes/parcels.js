const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const db = require('../config/db');
const auth = require('../middleware/auth');
const roleCheck = require('../middleware/roleCheck');
const { generateTrackingNumber } = require('../utils/trackingGenerator');

// GET /api/parcels
router.get('/', auth, async (req, res) => {
  try {
    const { status, priority } = req.query;
    let query = 'SELECT p.*, u.username as sender_name FROM parcels p JOIN users u ON p.sender_id = u.id';
    const params = [];
    const conditions = [];

    if (req.user.role === 'customer') {
      conditions.push('p.sender_id = ?');
      params.push(req.user.id);
    }
    if (status) {
      conditions.push('p.status = ?');
      params.push(status);
    }
    if (priority) {
      conditions.push('p.priority = ?');
      params.push(priority);
    }
    if (conditions.length > 0) {
      query += ' WHERE ' + conditions.join(' AND ');
    }
    query += ' ORDER BY p.created_at DESC';

    const [parcels] = await db.query(query, params);
    res.json(parcels);
  } catch (error) {
    console.error('List parcels error:', error);
    res.status(500).json({ message: 'Server error.' });
  }
});

// POST /api/parcels
router.post('/', auth, [
  body('receiver_name').trim().notEmpty().withMessage('Receiver name is required'),
  body('receiver_phone').trim().notEmpty().withMessage('Receiver phone is required'),
  body('receiver_address').trim().notEmpty().withMessage('Receiver address is required'),
  body('weight').optional().isFloat({ min: 0 }),
  body('priority').optional().isIn(['standard', 'express', 'overnight'])
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { receiver_name, receiver_phone, receiver_address, receiver_city, receiver_zip, weight, dimensions, description, priority, estimated_delivery } = req.body;
    const tracking_number = generateTrackingNumber();

    const [result] = await db.query(
      `INSERT INTO parcels (tracking_number, sender_id, receiver_name, receiver_phone, receiver_address, receiver_city, receiver_zip, weight, dimensions, description, priority, estimated_delivery)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [tracking_number, req.user.id, receiver_name, receiver_phone, receiver_address, receiver_city || null, receiver_zip || null, weight || null, dimensions || null, description || null, priority || 'standard', estimated_delivery || null]
    );

    await db.query(
      'INSERT INTO tracking_history (parcel_id, status, location, description) VALUES (?, ?, ?, ?)',
      [result.insertId, 'pending', 'Origin', 'Parcel registered in the system']
    );

    res.status(201).json({ message: 'Parcel created successfully', parcel: { id: result.insertId, tracking_number } });
  } catch (error) {
    console.error('Create parcel error:', error);
    res.status(500).json({ message: 'Server error.' });
  }
});

// GET /api/parcels/track/:trackingNumber - Public tracking
router.get('/track/:trackingNumber', async (req, res) => {
  try {
    const [parcels] = await db.query(
      'SELECT id, tracking_number, receiver_name, receiver_city, weight, status, priority, estimated_delivery, actual_delivery, created_at FROM parcels WHERE tracking_number = ?',
      [req.params.trackingNumber]
    );

    if (parcels.length === 0) {
      return res.status(404).json({ message: 'Parcel not found with this tracking number.' });
    }

    const [history] = await db.query(
      'SELECT status, location, description, timestamp FROM tracking_history WHERE parcel_id = ? ORDER BY timestamp ASC',
      [parcels[0].id]
    );

    res.json({ parcel: parcels[0], tracking_history: history });
  } catch (error) {
    console.error('Track parcel error:', error);
    res.status(500).json({ message: 'Server error.' });
  }
});

// GET /api/parcels/:id
router.get('/:id', auth, async (req, res) => {
  try {
    const [parcels] = await db.query(
      'SELECT p.*, u.username as sender_name FROM parcels p JOIN users u ON p.sender_id = u.id WHERE p.id = ?',
      [req.params.id]
    );

    if (parcels.length === 0) {
      return res.status(404).json({ message: 'Parcel not found.' });
    }

    const parcel = parcels[0];
    if (req.user.role === 'customer' && parcel.sender_id !== req.user.id) {
      return res.status(403).json({ message: 'Access denied.' });
    }

    const [history] = await db.query(
      'SELECT * FROM tracking_history WHERE parcel_id = ? ORDER BY timestamp ASC',
      [parcel.id]
    );

    res.json({ ...parcel, tracking_history: history });
  } catch (error) {
    console.error('Get parcel error:', error);
    res.status(500).json({ message: 'Server error.' });
  }
});

// PUT /api/parcels/:id
router.put('/:id', auth, roleCheck(['admin']), async (req, res) => {
  try {
    const { receiver_name, receiver_phone, receiver_address, receiver_city, receiver_zip, weight, dimensions, description, priority, estimated_delivery } = req.body;

    await db.query(
      `UPDATE parcels SET receiver_name = COALESCE(?, receiver_name), receiver_phone = COALESCE(?, receiver_phone),
       receiver_address = COALESCE(?, receiver_address), receiver_city = COALESCE(?, receiver_city),
       receiver_zip = COALESCE(?, receiver_zip), weight = COALESCE(?, weight), dimensions = COALESCE(?, dimensions),
       description = COALESCE(?, description), priority = COALESCE(?, priority),
       estimated_delivery = COALESCE(?, estimated_delivery) WHERE id = ?`,
      [receiver_name, receiver_phone, receiver_address, receiver_city, receiver_zip, weight, dimensions, description, priority, estimated_delivery, req.params.id]
    );

    res.json({ message: 'Parcel updated successfully.' });
  } catch (error) {
    console.error('Update parcel error:', error);
    res.status(500).json({ message: 'Server error.' });
  }
});

// PUT /api/parcels/:id/status
router.put('/:id/status', auth, roleCheck(['admin', 'courier']), async (req, res) => {
  try {
    const { status, location, description } = req.body;
    if (!status) {
      return res.status(400).json({ message: 'Status is required.' });
    }

    await db.query('UPDATE parcels SET status = ? WHERE id = ?', [status, req.params.id]);

    if (status === 'delivered') {
      await db.query('UPDATE parcels SET actual_delivery = NOW() WHERE id = ?', [req.params.id]);
    }

    await db.query(
      'INSERT INTO tracking_history (parcel_id, status, location, description) VALUES (?, ?, ?, ?)',
      [req.params.id, status, location || 'Unknown', description || `Status updated to ${status}`]
    );

    res.json({ message: 'Parcel status updated successfully.' });
  } catch (error) {
    console.error('Update status error:', error);
    res.status(500).json({ message: 'Server error.' });
  }
});

module.exports = router;
