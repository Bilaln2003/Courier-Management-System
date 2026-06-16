const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const db = require('../config/db');
const auth = require('../middleware/auth');
const roleCheck = require('../middleware/roleCheck');

// GET /api/branches
router.get('/', auth, async (req, res) => {
  try {
    const [branches] = await db.query(
      `SELECT b.*, u.username as manager_name
       FROM branches b LEFT JOIN users u ON b.manager_id = u.id
       ORDER BY b.name`
    );
    res.json(branches);
  } catch (error) {
    console.error('List branches error:', error);
    res.status(500).json({ message: 'Server error.' });
  }
});

// POST /api/branches
router.post('/', auth, roleCheck(['admin']), [
  body('name').trim().notEmpty().withMessage('Branch name is required'),
  body('address').trim().notEmpty().withMessage('Address is required'),
  body('city').trim().notEmpty().withMessage('City is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { name, address, city, phone, manager_id } = req.body;
    const [result] = await db.query(
      'INSERT INTO branches (name, address, city, phone, manager_id) VALUES (?, ?, ?, ?, ?)',
      [name, address, city, phone || null, manager_id || null]
    );

    res.status(201).json({ message: 'Branch created successfully', branch_id: result.insertId });
  } catch (error) {
    console.error('Create branch error:', error);
    res.status(500).json({ message: 'Server error.' });
  }
});

// PUT /api/branches/:id
router.put('/:id', auth, roleCheck(['admin']), async (req, res) => {
  try {
    const { name, address, city, phone, manager_id, is_active } = req.body;
    await db.query(
      `UPDATE branches SET name = COALESCE(?, name), address = COALESCE(?, address),
       city = COALESCE(?, city), phone = COALESCE(?, phone),
       manager_id = COALESCE(?, manager_id), is_active = COALESCE(?, is_active) WHERE id = ?`,
      [name, address, city, phone, manager_id, is_active, req.params.id]
    );
    res.json({ message: 'Branch updated successfully.' });
  } catch (error) {
    console.error('Update branch error:', error);
    res.status(500).json({ message: 'Server error.' });
  }
});

// DELETE /api/branches/:id (soft delete)
router.delete('/:id', auth, roleCheck(['admin']), async (req, res) => {
  try {
    await db.query('UPDATE branches SET is_active = FALSE WHERE id = ?', [req.params.id]);
    res.json({ message: 'Branch deactivated successfully.' });
  } catch (error) {
    console.error('Delete branch error:', error);
    res.status(500).json({ message: 'Server error.' });
  }
});

module.exports = router;
