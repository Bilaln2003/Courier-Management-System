const express = require('express');
const router = express.Router();
const db = require('../config/db');
const auth = require('../middleware/auth');
const roleCheck = require('../middleware/roleCheck');

// GET /api/pricing
router.get('/', async (req, res) => {
  try {
    const [pricing] = await db.query('SELECT * FROM pricing ORDER BY weight_min ASC');
    res.json(pricing);
  } catch (error) {
    console.error('List pricing error:', error);
    res.status(500).json({ message: 'Server error.' });
  }
});

// POST /api/pricing
router.post('/', auth, roleCheck(['admin']), async (req, res) => {
  try {
    const { weight_min, weight_max, base_price, per_km_rate, priority_multiplier } = req.body;

    if (weight_min === undefined || weight_max === undefined || base_price === undefined) {
      return res.status(400).json({ message: 'weight_min, weight_max, and base_price are required.' });
    }

    const [result] = await db.query(
      'INSERT INTO pricing (weight_min, weight_max, base_price, per_km_rate, priority_multiplier) VALUES (?, ?, ?, ?, ?)',
      [weight_min, weight_max, base_price, per_km_rate || 0, priority_multiplier || 1.00]
    );

    res.status(201).json({ message: 'Pricing tier created', pricing_id: result.insertId });
  } catch (error) {
    console.error('Create pricing error:', error);
    res.status(500).json({ message: 'Server error.' });
  }
});

// POST /api/pricing/calculate
router.post('/calculate', async (req, res) => {
  try {
    const { weight, priority, distance_km } = req.body;

    if (!weight) {
      return res.status(400).json({ message: 'Weight is required.' });
    }

    const [tiers] = await db.query(
      'SELECT * FROM pricing WHERE weight_min <= ? AND weight_max >= ? LIMIT 1',
      [weight, weight]
    );

    if (tiers.length === 0) {
      return res.status(404).json({ message: 'No pricing tier found for this weight.' });
    }

    const tier = tiers[0];
    let price = parseFloat(tier.base_price);

    if (distance_km) {
      price += parseFloat(tier.per_km_rate) * parseFloat(distance_km);
    }

    const multipliers = { standard: 1.0, express: 1.5, overnight: 2.0 };
    const priorityMultiplier = multipliers[priority] || 1.0;
    price *= priorityMultiplier;

    res.json({
      weight,
      priority: priority || 'standard',
      base_price: tier.base_price,
      distance_km: distance_km || 0,
      priority_multiplier: priorityMultiplier,
      total_price: Math.round(price * 100) / 100
    });
  } catch (error) {
    console.error('Calculate pricing error:', error);
    res.status(500).json({ message: 'Server error.' });
  }
});

module.exports = router;
