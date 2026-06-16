const express = require('express');
const router = express.Router();
const db = require('../config/db');
const auth = require('../middleware/auth');
const roleCheck = require('../middleware/roleCheck');

// GET /api/assignments
router.get('/', auth, roleCheck(['admin']), async (req, res) => {
  try {
    const [assignments] = await db.query(
      `SELECT a.*, p.tracking_number, p.receiver_name, p.receiver_city, p.status as parcel_status,
       u.username as courier_name
       FROM assignments a
       JOIN parcels p ON a.parcel_id = p.id
       JOIN couriers c ON a.courier_id = c.id
       JOIN users u ON c.user_id = u.id
       ORDER BY a.assigned_at DESC`
    );
    res.json(assignments);
  } catch (error) {
    console.error('List assignments error:', error);
    res.status(500).json({ message: 'Server error.' });
  }
});

// POST /api/assignments
router.post('/', auth, roleCheck(['admin']), async (req, res) => {
  try {
    const { parcel_id, courier_id, notes } = req.body;

    if (!parcel_id || !courier_id) {
      return res.status(400).json({ message: 'Parcel ID and Courier ID are required.' });
    }

    const [result] = await db.query(
      'INSERT INTO assignments (parcel_id, courier_id, notes) VALUES (?, ?, ?)',
      [parcel_id, courier_id, notes || null]
    );

    await db.query('UPDATE parcels SET status = ? WHERE id = ?', ['picked_up', parcel_id]);

    await db.query(
      'INSERT INTO tracking_history (parcel_id, status, location, description) VALUES (?, ?, ?, ?)',
      [parcel_id, 'picked_up', 'Courier Assigned', 'Parcel assigned to courier for delivery']
    );

    res.status(201).json({ message: 'Assignment created successfully', assignment_id: result.insertId });
  } catch (error) {
    console.error('Create assignment error:', error);
    res.status(500).json({ message: 'Server error.' });
  }
});

// PUT /api/assignments/:id/status
router.put('/:id/status', auth, roleCheck(['admin', 'courier']), async (req, res) => {
  try {
    const { status, notes } = req.body;

    if (!status) {
      return res.status(400).json({ message: 'Status is required.' });
    }

    let updateQuery = 'UPDATE assignments SET status = ?';
    const params = [status];

    if (status === 'in_progress') {
      updateQuery += ', picked_up_at = NOW()';
    } else if (status === 'completed') {
      updateQuery += ', delivered_at = NOW()';
    }

    if (notes) {
      updateQuery += ', notes = ?';
      params.push(notes);
    }

    updateQuery += ' WHERE id = ?';
    params.push(req.params.id);

    await db.query(updateQuery, params);

    const [assignments] = await db.query('SELECT parcel_id, courier_id FROM assignments WHERE id = ?', [req.params.id]);

    if (assignments.length > 0) {
      const assignment = assignments[0];

      if (status === 'completed') {
        await db.query('UPDATE parcels SET status = ?, actual_delivery = NOW() WHERE id = ?', ['delivered', assignment.parcel_id]);
        await db.query('UPDATE couriers SET total_deliveries = total_deliveries + 1 WHERE id = ?', [assignment.courier_id]);
        await db.query(
          'INSERT INTO tracking_history (parcel_id, status, location, description) VALUES (?, ?, ?, ?)',
          [assignment.parcel_id, 'delivered', 'Destination', 'Parcel delivered successfully']
        );
      } else if (status === 'failed') {
        await db.query('UPDATE parcels SET status = ? WHERE id = ?', ['returned', assignment.parcel_id]);
        await db.query(
          'INSERT INTO tracking_history (parcel_id, status, location, description) VALUES (?, ?, ?, ?)',
          [assignment.parcel_id, 'returned', 'Return', 'Delivery attempt failed']
        );
      }
    }

    res.json({ message: 'Assignment status updated successfully.' });
  } catch (error) {
    console.error('Update assignment status error:', error);
    res.status(500).json({ message: 'Server error.' });
  }
});

module.exports = router;
