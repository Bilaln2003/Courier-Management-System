const express = require('express');
const router = express.Router();
const db = require('../config/db');
const auth = require('../middleware/auth');
const roleCheck = require('../middleware/roleCheck');

// GET /api/payments
router.get('/', auth, async (req, res) => {
  try {
    let query = `SELECT pay.*, p.tracking_number, p.receiver_name
                 FROM payments pay JOIN parcels p ON pay.parcel_id = p.id`;
    const params = [];

    if (req.user.role === 'customer') {
      query += ' WHERE p.sender_id = ?';
      params.push(req.user.id);
    }

    query += ' ORDER BY pay.created_at DESC';
    const [payments] = await db.query(query, params);
    res.json(payments);
  } catch (error) {
    console.error('List payments error:', error);
    res.status(500).json({ message: 'Server error.' });
  }
});

// POST /api/payments
router.post('/', auth, async (req, res) => {
  try {
    const { parcel_id, amount, payment_method } = req.body;

    if (!parcel_id || !amount) {
      return res.status(400).json({ message: 'Parcel ID and amount are required.' });
    }

    const transaction_id = 'TXN-' + Date.now();
    const [result] = await db.query(
      'INSERT INTO payments (parcel_id, amount, payment_method, payment_status, transaction_id, paid_at) VALUES (?, ?, ?, ?, ?, NOW())',
      [parcel_id, amount, payment_method || 'cash', 'completed', transaction_id]
    );

    res.status(201).json({ message: 'Payment recorded', payment_id: result.insertId, transaction_id });
  } catch (error) {
    console.error('Create payment error:', error);
    res.status(500).json({ message: 'Server error.' });
  }
});

// GET /api/payments/:id
router.get('/:id', auth, async (req, res) => {
  try {
    const [payments] = await db.query(
      `SELECT pay.*, p.tracking_number, p.receiver_name, p.sender_id
       FROM payments pay JOIN parcels p ON pay.parcel_id = p.id WHERE pay.id = ?`,
      [req.params.id]
    );

    if (payments.length === 0) {
      return res.status(404).json({ message: 'Payment not found.' });
    }

    const payment = payments[0];
    if (req.user.role === 'customer' && payment.sender_id !== req.user.id) {
      return res.status(403).json({ message: 'Access denied.' });
    }

    res.json(payment);
  } catch (error) {
    console.error('Get payment error:', error);
    res.status(500).json({ message: 'Server error.' });
  }
});

// PUT /api/payments/:id/status
router.put('/:id/status', auth, roleCheck(['admin']), async (req, res) => {
  try {
    const { payment_status } = req.body;
    if (!payment_status) {
      return res.status(400).json({ message: 'Payment status is required.' });
    }

    await db.query('UPDATE payments SET payment_status = ? WHERE id = ?', [payment_status, req.params.id]);
    res.json({ message: 'Payment status updated.' });
  } catch (error) {
    console.error('Update payment status error:', error);
    res.status(500).json({ message: 'Server error.' });
  }
});

module.exports = router;
